const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get treatment notes for a patient
router.get('/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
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
      const error = new Error('Patient not found');
      error.statusCode = 404;
      return next(error);
    }

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Get treatment notes
    const params = {
      TableName: 'clinic_patient_treatment_notes',
      IndexName: 'patient-treatment-notes-index',
      KeyConditionExpression: 'patientId = :patientId',
      ExpressionAttributeValues: {
        ':patientId': patientId
      },
      ScanIndexForward: false // Get newest first
    };

    const result = await docClient.send(new QueryCommand(params));
    
    res.json({
      notes: result.Items || [],
      count: result.Items ? result.Items.length : 0
    });

  } catch (error) {
    console.error('Get treatment notes error:', error);
    next(error);
  }
});

// Create new treatment note
router.post('/:patientId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('category').notEmpty().trim().isIn(['consultation', 'diagnosis', 'treatment', 'medication', 'procedure', 'follow-up']),
  body('content').notEmpty().trim().isLength({ min: 1, max: 5000 }),
  body('date').optional().isISO8601()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { patientId } = req.params;
    const { category, content, date } = req.body;
    const user = req.user;

    // Verify patient exists and user has access
    const patientParams = {
      TableName: 'clinic_patients',
      Key: { patientId }
    };

    const patientResult = await docClient.send(new GetCommand(patientParams));
    if (!patientResult.Item) {
      const error = new Error('Patient not found');
      error.statusCode = 404;
      return next(error);
    }

    if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const noteId = uuidv4();
    const now = new Date().toISOString();

    const note = {
      noteId,
      patientId,
      clinicId: patientResult.Item.clinicId,
      category,
      content,
      date: date || now,
      createdAt: now,
      updatedAt: now,
      createdBy: user.userId,
      createdByName: `${user.firstName} ${user.lastName}`
    };

    const params = {
      TableName: 'clinic_patient_treatment_notes',
      Item: note
    };

    await docClient.send(new PutCommand(params));

    res.status(201).json({
      message: 'Treatment note created successfully',
      note
    });

  } catch (error) {
    console.error('Create treatment note error:', error);
    next(error);
  }
});

// Update treatment note
router.put('/:patientId/:noteId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('category').optional().isIn(['consultation', 'diagnosis', 'treatment', 'medication', 'procedure', 'follow-up']),
  body('content').optional().trim().isLength({ min: 1, max: 5000 }),
  body('date').optional().isISO8601()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { patientId, noteId } = req.params;
    const updateData = req.body;
    const user = req.user;

    // Get existing note
    const params = {
      TableName: 'clinic_patient_treatment_notes',
      Key: { noteId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Treatment note not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingNote = result.Item;

    // Verify clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingNote.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Only allow creator or clinic admin to edit
    if (user.role === 'staff' && user.userId !== existingNote.createdBy) {
      const error = new Error('You can only edit your own notes');
      error.statusCode = 403;
      return next(error);
    }

    // Prepare update expression
    let updateExpression = 'SET updatedAt = :now';
    let expressionAttributeValues = {
      ':now': new Date().toISOString()
    };

    const fields = ['category', 'content', 'date'];
    fields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateExpression += `, ${field} = :${field}`;
        expressionAttributeValues[`:${field}`] = updateData[field];
      }
    });

    const updateParams = {
      TableName: 'clinic_patient_treatment_notes',
      Key: { noteId, patientId },
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'Treatment note updated successfully',
      note: updateResult.Attributes
    });

  } catch (error) {
    console.error('Update treatment note error:', error);
    next(error);
  }
});

// Delete treatment note
router.delete('/:patientId/:noteId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    const { patientId, noteId } = req.params;
    const user = req.user;

    // Get existing note
    const params = {
      TableName: 'clinic_patient_treatment_notes',
      Key: { noteId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Treatment note not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingNote = result.Item;

    // Verify clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingNote.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const deleteParams = {
      TableName: 'clinic_patient_treatment_notes',
      Key: { noteId, patientId }
    };

    await docClient.send(new DeleteCommand(deleteParams));

    res.json({ message: 'Treatment note deleted successfully' });

  } catch (error) {
    console.error('Delete treatment note error:', error);
    next(error);
  }
});

module.exports = router;