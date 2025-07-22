const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get cases for a patient
router.get('/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res) => {
  try {
    const { patientId } = req.params;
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

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get patient cases
    const params = {
      TableName: 'clinic_patient_cases',
      IndexName: 'patient-cases-index',
      KeyConditionExpression: 'patientId = :patientId',
      ExpressionAttributeValues: {
        ':patientId': patientId
      },
      ScanIndexForward: false // Get newest first
    };

    const result = await docClient.send(new QueryCommand(params));
    
    res.json({
      cases: result.Items || [],
      count: result.Items ? result.Items.length : 0
    });

  } catch (error) {
    console.error('Get patient cases error:', error);
    res.status(500).json({ error: 'Failed to retrieve patient cases' });
  }
});

// Get single case
router.get('/:patientId/:caseId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res) => {
  try {
    const { patientId, caseId } = req.params;
    const user = req.user;

    const params = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Case not found' });
    }

    const caseRecord = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== caseRecord.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ case: caseRecord });

  } catch (error) {
    console.error('Get case error:', error);
    res.status(500).json({ error: 'Failed to retrieve case' });
  }
});

// Create new case
router.post('/:patientId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('caseName').notEmpty().trim().isLength({ min: 1, max: 200 }),
  body('type').optional().trim().isLength({ max: 100 }),
  body('includeCancelled').optional().isBoolean(),
  body('includeNoShow').optional().isBoolean(),
  body('referral').optional().isBoolean(),
  body('notes').optional().trim().isLength({ max: 2000 }),
  body('appointments').optional().isArray(),
  body('files').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { patientId } = req.params;
    const {
      caseName,
      type,
      includeCancelled,
      includeNoShow,
      referral,
      notes,
      appointments,
      files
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

    if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const caseId = uuidv4();
    const now = new Date().toISOString();

    const caseRecord = {
      caseId,
      patientId,
      clinicId: patientResult.Item.clinicId,
      caseName,
      type: type || '',
      includeCancelled: includeCancelled || false,
      includeNoShow: includeNoShow || false,
      referral: referral || false,
      notes: notes || '',
      appointments: appointments || [],
      files: files || [],
      status: 'active',
      createdAt: now,
      updatedAt: now,
      createdBy: user.userId,
      createdByName: `${user.firstName} ${user.lastName}`
    };

    const params = {
      TableName: 'clinic_patient_cases',
      Item: caseRecord
    };

    await docClient.send(new PutCommand(params));

    res.status(201).json({
      message: 'Case created successfully',
      case: caseRecord
    });

  } catch (error) {
    console.error('Create case error:', error);
    res.status(500).json({ error: 'Failed to create case' });
  }
});

// Update case
router.put('/:patientId/:caseId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('caseName').optional().trim().isLength({ min: 1, max: 200 }),
  body('type').optional().trim().isLength({ max: 100 }),
  body('includeCancelled').optional().isBoolean(),
  body('includeNoShow').optional().isBoolean(),
  body('referral').optional().isBoolean(),
  body('notes').optional().trim().isLength({ max: 2000 }),
  body('appointments').optional().isArray(),
  body('files').optional().isArray(),
  body('status').optional().isIn(['active', 'closed', 'on-hold'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { patientId, caseId } = req.params;
    const updateData = req.body;
    const user = req.user;

    // Get existing case
    const params = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Case not found' });
    }

    const existingCase = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingCase.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Only allow creator or clinic admin to edit
    if (user.role === 'staff' && user.userId !== existingCase.createdBy) {
      return res.status(403).json({ error: 'You can only edit cases you created' });
    }

    // Prepare update expression
    let updateExpression = 'SET updatedAt = :now';
    let expressionAttributeValues = {
      ':now': new Date().toISOString()
    };

    const fields = [
      'caseName', 'type', 'includeCancelled', 'includeNoShow', 
      'referral', 'notes', 'appointments', 'files', 'status'
    ];
    
    fields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateExpression += `, ${field} = :${field}`;
        expressionAttributeValues[`:${field}`] = updateData[field];
      }
    });

    const updateParams = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId },
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'Case updated successfully',
      case: updateResult.Attributes
    });

  } catch (error) {
    console.error('Update case error:', error);
    res.status(500).json({ error: 'Failed to update case' });
  }
});

// Delete case
router.delete('/:patientId/:caseId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res) => {
  try {
    const { patientId, caseId } = req.params;
    const user = req.user;

    // Get existing case
    const params = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Case not found' });
    }

    const existingCase = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingCase.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const deleteParams = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId }
    };

    await docClient.send(new DeleteCommand(deleteParams));

    res.json({ message: 'Case deleted successfully' });

  } catch (error) {
    console.error('Delete case error:', error);
    res.status(500).json({ error: 'Failed to delete case' });
  }
});

// Add appointment to case
router.post('/:patientId/:caseId/appointments', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('appointmentId').notEmpty().isUUID(),
  body('appointmentDate').notEmpty().isISO8601(),
  body('type').notEmpty().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { patientId, caseId } = req.params;
    const { appointmentId, appointmentDate, type } = req.body;
    const user = req.user;

    // Get existing case
    const params = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Case not found' });
    }

    const existingCase = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingCase.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if appointment is already added
    const existingAppointments = existingCase.appointments || [];
    if (existingAppointments.some(apt => apt.appointmentId === appointmentId)) {
      return res.status(400).json({ error: 'Appointment already added to case' });
    }

    // Add appointment to case
    const updatedAppointments = [
      ...existingAppointments,
      { appointmentId, appointmentDate, type, addedAt: new Date().toISOString() }
    ];

    const updateParams = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId },
      UpdateExpression: 'SET appointments = :appointments, updatedAt = :now',
      ExpressionAttributeValues: {
        ':appointments': updatedAppointments,
        ':now': new Date().toISOString()
      },
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'Appointment added to case successfully',
      case: updateResult.Attributes
    });

  } catch (error) {
    console.error('Add appointment to case error:', error);
    res.status(500).json({ error: 'Failed to add appointment to case' });
  }
});

// Remove appointment from case
router.delete('/:patientId/:caseId/appointments/:appointmentId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res) => {
  try {
    const { patientId, caseId, appointmentId } = req.params;
    const user = req.user;

    // Get existing case
    const params = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Case not found' });
    }

    const existingCase = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingCase.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Remove appointment from case
    const existingAppointments = existingCase.appointments || [];
    const updatedAppointments = existingAppointments.filter(apt => apt.appointmentId !== appointmentId);

    const updateParams = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId },
      UpdateExpression: 'SET appointments = :appointments, updatedAt = :now',
      ExpressionAttributeValues: {
        ':appointments': updatedAppointments,
        ':now': new Date().toISOString()
      },
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'Appointment removed from case successfully',
      case: updateResult.Attributes
    });

  } catch (error) {
    console.error('Remove appointment from case error:', error);
    res.status(500).json({ error: 'Failed to remove appointment from case' });
  }
});

module.exports = router;