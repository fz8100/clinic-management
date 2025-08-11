const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// Note: SOAP notes and Treatment notes are now completely separate systems
// Treatment notes are created independently via their own dedicated forms

const router = express.Router();

// Get SOAP notes for a patient
router.get('/patient/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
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

    // Get SOAP notes
    const params = {
      TableName: 'clinic_soap_notes',
      IndexName: 'patient-soap-notes-index',
      KeyConditionExpression: 'patientId = :patientId',
      ExpressionAttributeValues: {
        ':patientId': patientId
      },
      ScanIndexForward: false // Get newest first
    };

    const result = await docClient.send(new QueryCommand(params));
    
    res.json({
      soapNotes: result.Items || [],
      count: result.Items ? result.Items.length : 0
    });

  } catch (error) {
    console.error('Get SOAP notes error:', error);
    next(error);
  }
});

// Get SOAP notes for an appointment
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

    // Staff can only view their own appointments
    if (user.role === 'staff' && user.userId !== appointment.staffId) {
      const error = new Error('You can only view SOAP notes for your own appointments');
      error.statusCode = 403;
      return next(error);
    }

    // Get SOAP notes for appointment
    const params = {
      TableName: 'clinic_soap_notes',
      IndexName: 'appointment-soap-notes-index',
      KeyConditionExpression: 'appointmentId = :appointmentId',
      ExpressionAttributeValues: {
        ':appointmentId': appointmentId
      }
    };

    const result = await docClient.send(new QueryCommand(params));
    
    res.json({
      soapNotes: result.Items || [],
      count: result.Items ? result.Items.length : 0,
      appointment
    });

  } catch (error) {
    console.error('Get appointment SOAP notes error:', error);
    next(error);
  }
});

// Get single SOAP note
router.get('/:noteId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { noteId } = req.params;
    const user = req.user;

    const params = {
      TableName: 'clinic_soap_notes',
      Key: { noteId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      const error = new Error('SOAP note not found');
      error.statusCode = 404;
      return next(error);
    }

    const soapNote = result.Item;

    // Check access permissions
    if (user.role !== 'super_admin' && user.clinicId !== soapNote.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Staff can only view their own notes
    if (user.role === 'staff' && user.userId !== soapNote.createdBy) {
      const error = new Error('You can only view your own SOAP notes');
      error.statusCode = 403;
      return next(error);
    }

    res.json({ soapNote });

  } catch (error) {
    console.error('Get SOAP note error:', error);
    next(error);
  }
});

// Create new SOAP note
router.post('/', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('patientId').notEmpty().isString(),
  body('appointmentId').notEmpty().isString().withMessage('Appointment ID is required'),
  body('templateId').notEmpty().isString(),
  body('soapData').isObject(),
  body('bodyChartData').optional().isObject(),
  body('finalized').optional().isBoolean()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { patientId, appointmentId, templateId, soapData, bodyChartData, finalized = false } = req.body;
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

    // Verify template exists and user has access
    const templateParams = {
      TableName: 'clinic_soap_templates',
      Key: { templateId }
    };

    const templateResult = await docClient.send(new GetCommand(templateParams));
    if (!templateResult.Item) {
      const error = new Error('SOAP template not found');
      error.statusCode = 404;
      return next(error);
    }

    if (user.role !== 'super_admin' && user.clinicId !== templateResult.Item.clinicId) {
      const error = new Error('Template access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Verify appointment (required)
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
    
    if (user.role !== 'super_admin' && user.clinicId !== appointment.clinicId) {
      const error = new Error('Appointment access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Staff can only create notes for their own appointments
    if (user.role === 'staff' && user.userId !== appointment.staffId) {
      const error = new Error('You can only create SOAP notes for your own appointments');
      error.statusCode = 403;
      return next(error);
    }

    // Verify appointment is for the specified patient
    if (appointment.patientId !== patientId) {
      const error = new Error('Appointment does not belong to this patient');
      error.statusCode = 400;
      return next(error);
    }

    const noteId = uuidv4();
    const now = new Date().toISOString();

    const soapNote = {
      noteId,
      patientId,
      appointmentId, // Now required
      templateId,
      templateName: templateResult.Item.templateName,
      soapData,
      bodyChartData: bodyChartData || null,
      clinicId: patientResult.Item.clinicId,
      createdBy: user.userId,
      createdByName: `${user.firstName} ${user.lastName}`,
      finalized,
      createdAt: now,
      updatedAt: now
    };

    const params = {
      TableName: 'clinic_soap_notes',
      Item: soapNote
    };

    await docClient.send(new PutCommand(params));

    // Note: SOAP notes and treatment notes are now completely separate
    // Treatment notes must be created explicitly through their own form

    res.status(201).json({
      message: 'SOAP note created successfully',
      soapNote
    });

  } catch (error) {
    console.error('Create SOAP note error:', error);
    next(error);
  }
});

// Update SOAP note
router.put('/:noteId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('soapData').optional().isObject(),
  body('bodyChartData').optional().isObject(),
  body('finalized').optional().isBoolean()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { noteId } = req.params;
    const updateData = req.body;
    const user = req.user;

    // Get existing note
    const params = {
      TableName: 'clinic_soap_notes',
      Key: { noteId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('SOAP note not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingNote = result.Item;

    // Check permissions
    if (user.role !== 'super_admin' && user.clinicId !== existingNote.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Only allow creator or clinic admin to edit
    if (user.role === 'staff' && user.userId !== existingNote.createdBy) {
      const error = new Error('You can only edit your own SOAP notes');
      error.statusCode = 403;
      return next(error);
    }

    // Don't allow editing finalized notes unless admin
    if (existingNote.finalized && user.role === 'staff') {
      const error = new Error('Cannot edit finalized SOAP notes');
      error.statusCode = 403;
      return next(error);
    }

    // Prepare update expression
    let updateExpression = 'SET updatedAt = :now';
    let expressionAttributeValues = {
      ':now': new Date().toISOString()
    };

    const fields = ['soapData', 'bodyChartData', 'finalized'];
    fields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateExpression += `, ${field} = :${field}`;
        expressionAttributeValues[`:${field}`] = updateData[field];
      }
    });

    const updateParams = {
      TableName: 'clinic_soap_notes',
      Key: { noteId },
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    // Note: SOAP notes and treatment notes are completely separate - no auto-sync

    res.json({
      message: 'SOAP note updated successfully',
      soapNote: updateResult.Attributes
    });

  } catch (error) {
    console.error('Update SOAP note error:', error);
    next(error);
  }
});

// Delete SOAP note
router.delete('/:noteId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    const { noteId } = req.params;
    const user = req.user;

    // Get existing note
    const params = {
      TableName: 'clinic_soap_notes',
      Key: { noteId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('SOAP note not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingNote = result.Item;

    // Check permissions
    if (user.role !== 'super_admin' && user.clinicId !== existingNote.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const deleteParams = {
      TableName: 'clinic_soap_notes',
      Key: { noteId }
    };

    await docClient.send(new DeleteCommand(deleteParams));

    // Note: SOAP notes and treatment notes are completely separate - no cascading deletes

    res.json({ message: 'SOAP note deleted successfully' });

  } catch (error) {
    console.error('Delete SOAP note error:', error);
    next(error);
  }
});

// Finalize SOAP note
router.post('/:noteId/finalize', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { noteId } = req.params;
    const user = req.user;

    // Get existing note
    const params = {
      TableName: 'clinic_soap_notes',
      Key: { noteId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('SOAP note not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingNote = result.Item;

    // Check permissions
    if (user.role !== 'super_admin' && user.clinicId !== existingNote.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Only allow creator or admin to finalize
    if (user.role === 'staff' && user.userId !== existingNote.createdBy) {
      const error = new Error('You can only finalize your own SOAP notes');
      error.statusCode = 403;
      return next(error);
    }

    if (existingNote.finalized) {
      const error = new Error('SOAP note is already finalized');
      error.statusCode = 400;
      return next(error);
    }

    const updateParams = {
      TableName: 'clinic_soap_notes',
      Key: { noteId },
      UpdateExpression: 'SET finalized = :true, updatedAt = :now, finalizedAt = :now, finalizedBy = :userId',
      ExpressionAttributeValues: {
        ':true': true,
        ':now': new Date().toISOString(),
        ':userId': user.userId
      },
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'SOAP note finalized successfully',
      soapNote: updateResult.Attributes
    });

  } catch (error) {
    console.error('Finalize SOAP note error:', error);
    next(error);
  }
});

module.exports = router;