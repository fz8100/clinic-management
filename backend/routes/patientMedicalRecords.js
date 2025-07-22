const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get medical records for a patient
router.get('/patient/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const user = req.user;
    
    // First verify patient exists and user has access
    const patientParams = {
      TableName: 'clinic_patients',
      Key: { patientId }
    };

    const patientResult = await docClient.send(new GetCommand(patientParams));
    
    if (!patientResult.Item) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const patient = patientResult.Item;

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== patient.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get medical records
    const params = {
      TableName: 'clinic_patient_medical_records',
      IndexName: 'patient-medical-records-index',
      KeyConditionExpression: 'patientId = :patientId',
      ExpressionAttributeValues: {
        ':patientId': patientId
      },
      ScanIndexForward: false // Sort by createdAt descending (newest first)
    };

    const result = await docClient.send(new QueryCommand(params));
    
    res.json({ 
      medicalRecords: result.Items || [],
      count: result.Items?.length || 0
    });
  } catch (error) {
    console.error('Get medical records error:', error);
    res.status(500).json({ error: 'Failed to retrieve medical records' });
  }
});

// Get single medical record
router.get('/:recordId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res) => {
  try {
    const { recordId } = req.params;
    const user = req.user;

    const params = {
      TableName: 'clinic_patient_medical_records',
      Key: { recordId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      return res.status(404).json({ error: 'Medical record not found' });
    }

    const record = result.Item;

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== record.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ medicalRecord: record });

  } catch (error) {
    console.error('Get medical record error:', error);
    res.status(500).json({ error: 'Failed to retrieve medical record' });
  }
});

// Create new medical record
router.post('/', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('patientId').notEmpty().trim(),
  body('recordType').notEmpty().trim().isIn(['diagnosis', 'lab_result', 'imaging', 'vaccination', 'surgery', 'other']),
  body('title').notEmpty().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().trim(),
  body('date').notEmpty().isISO8601(),
  body('attachments').optional().isArray(),
  body('tags').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { 
      patientId, 
      recordType,
      title,
      description,
      date,
      attachments = [],
      tags = []
    } = req.body;
    const user = req.user;

    // Verify patient exists and user has access
    const patientParams = {
      TableName: 'clinic_patients',
      Key: { patientId }
    };

    const patientResult = await docClient.send(new GetCommand(patientParams));
    
    if (!patientResult.Item) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const patient = patientResult.Item;

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== patient.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const recordId = uuidv4();
    const now = new Date().toISOString();

    const medicalRecord = {
      recordId,
      patientId,
      clinicId: user.clinicId,
      recordType,
      title,
      description: description || '',
      date,
      attachments,
      tags,
      createdAt: now,
      updatedAt: now,
      createdBy: user.userId,
      updatedBy: user.userId
    };

    const params = {
      TableName: 'clinic_patient_medical_records',
      Item: medicalRecord
    };

    await docClient.send(new PutCommand(params));

    res.status(201).json({
      message: 'Medical record created successfully',
      medicalRecord
    });

  } catch (error) {
    console.error('Create medical record error:', error);
    res.status(500).json({ error: 'Failed to create medical record' });
  }
});

// Update medical record
router.put('/:recordId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('title').optional().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().trim(),
  body('date').optional().isISO8601(),
  body('attachments').optional().isArray(),
  body('tags').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { recordId } = req.params;
    const updateData = req.body;
    const user = req.user;

    // Get existing record
    const params = {
      TableName: 'clinic_patient_medical_records',
      Key: { recordId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Medical record not found' });
    }

    const existingRecord = result.Item;

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== existingRecord.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Prepare update expression
    let updateExpression = 'SET updatedAt = :now, updatedBy = :updatedBy';
    let expressionAttributeValues = {
      ':now': new Date().toISOString(),
      ':updatedBy': user.userId
    };
    let expressionAttributeNames = {};

    // Build update expression dynamically
    const updateFields = ['title', 'description', 'date', 'attachments', 'tags'];
    updateFields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateExpression += `, #${field} = :${field}`;
        expressionAttributeNames[`#${field}`] = field;
        expressionAttributeValues[`:${field}`] = updateData[field];
      }
    });

    const updateParams = {
      TableName: 'clinic_patient_medical_records',
      Key: { recordId },
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: Object.keys(expressionAttributeNames).length > 0 ? 
        expressionAttributeNames : undefined,
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'Medical record updated successfully',
      medicalRecord: updateResult.Attributes
    });

  } catch (error) {
    console.error('Update medical record error:', error);
    res.status(500).json({ error: 'Failed to update medical record' });
  }
});

// Delete medical record
router.delete('/:recordId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res) => {
  try {
    const { recordId } = req.params;
    const user = req.user;

    // Get record to check permissions
    const params = {
      TableName: 'clinic_patient_medical_records',
      Key: { recordId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Medical record not found' });
    }

    const record = result.Item;

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== record.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Delete the record
    const deleteParams = {
      TableName: 'clinic_patient_medical_records',
      Key: { recordId }
    };

    await docClient.send(new DeleteCommand(deleteParams));

    res.json({ message: 'Medical record deleted successfully' });

  } catch (error) {
    console.error('Delete medical record error:', error);
    res.status(500).json({ error: 'Failed to delete medical record' });
  }
});

module.exports = router;