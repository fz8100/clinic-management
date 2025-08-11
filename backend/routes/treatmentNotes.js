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

// Create new treatment note for appointment
router.post('/:patientId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('appointmentId').notEmpty().isString().withMessage('Appointment ID is required'),
  body('content').notEmpty().trim().isLength({ min: 1, max: 5000 }).withMessage('Treatment notes content is required'),
  body('category').optional().isIn(['consultation', 'diagnosis', 'treatment', 'medication', 'procedure', 'follow-up'])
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
    const { appointmentId, content, category = 'treatment' } = req.body;
    const user = req.user;

    // Verify appointment exists and user has access
    const appointmentParams = {
      TableName: 'clinic_appointments',
      Key: { appointmentId }
    };

    const appointmentResult = await docClient.send(new GetCommand(appointmentParams));
    if (!appointmentResult.Item) {
      const error = new Error('Appointment not found');
      error.statusCode = 404;
      return next(error);
    }

    const appointment = appointmentResult.Item;

    // Verify appointment belongs to the patient
    if (appointment.patientId !== patientId) {
      const error = new Error('Appointment does not belong to this patient');
      error.statusCode = 400;
      return next(error);
    }

    // Check access permissions
    if (user.role !== 'super_admin' && user.clinicId !== appointment.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Staff can only create notes for their own appointments
    if (user.role === 'staff' && user.userId !== appointment.staffId) {
      const error = new Error('You can only create treatment notes for your own appointments');
      error.statusCode = 403;
      return next(error);
    }

    // Check if treatment note already exists for this appointment
    const existingNoteParams = {
      TableName: 'clinic_patient_treatment_notes',
      IndexName: 'appointment-treatment-notes-index',
      KeyConditionExpression: 'appointmentId = :appointmentId',
      ExpressionAttributeValues: {
        ':appointmentId': appointmentId
      }
    };

    const existingNoteResult = await docClient.send(new QueryCommand(existingNoteParams));
    if (existingNoteResult.Items && existingNoteResult.Items.length > 0) {
      const error = new Error('Treatment note already exists for this appointment');
      error.statusCode = 400;
      return next(error);
    }

    const noteId = uuidv4();
    const now = new Date().toISOString();

    const note = {
      noteId,
      patientId,
      appointmentId,
      clinicId: appointment.clinicId,
      category,
      content,
      date: appointment.appointmentDate, // Use appointment date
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

// Get treatment note for a specific appointment
router.get('/appointment/:appointmentId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { appointmentId } = req.params;
    const user = req.user;

    // First verify appointment exists and user has access
    const appointmentParams = {
      TableName: 'clinic_appointments',
      Key: { appointmentId }
    };

    const appointmentResult = await docClient.send(new GetCommand(appointmentParams));
    if (!appointmentResult.Item) {
      const error = new Error('Appointment not found');
      error.statusCode = 404;
      return next(error);
    }

    const appointment = appointmentResult.Item;

    // Check access permissions
    if (user.role !== 'super_admin' && user.clinicId !== appointment.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Staff can only view notes for their own appointments
    if (user.role === 'staff' && user.userId !== appointment.staffId) {
      const error = new Error('You can only view treatment notes for your own appointments');
      error.statusCode = 403;
      return next(error);
    }

    // Get treatment note for appointment
    const params = {
      TableName: 'clinic_patient_treatment_notes',
      IndexName: 'appointment-treatment-notes-index',
      KeyConditionExpression: 'appointmentId = :appointmentId',
      ExpressionAttributeValues: {
        ':appointmentId': appointmentId
      }
    };

    const result = await docClient.send(new QueryCommand(params));
    
    res.json({
      note: result.Items && result.Items.length > 0 ? result.Items[0] : null,
      hasNote: result.Items && result.Items.length > 0
    });

  } catch (error) {
    console.error('Get appointment treatment note error:', error);
    next(error);
  }
});

// Get treatment notes for patient (for patient dashboard access)
router.get('/patient-access/:patientId', authenticate, async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const user = req.user;

    // Patients can only access their own notes
    if (user.role === 'patient' && user.userId !== patientId) {
      const error = new Error('You can only access your own treatment notes');
      error.statusCode = 403;
      return next(error);
    }

    // Staff/admin access control (existing logic for clinic access)
    if (user.role !== 'patient') {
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
    console.error('Get patient treatment notes error:', error);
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