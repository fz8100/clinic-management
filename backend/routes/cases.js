const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get cases for a patient
router.get('/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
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
    next(error);
  }
});

// Get single case
router.get('/:patientId/:caseId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { patientId, caseId } = req.params;
    const user = req.user;

    const params = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Case not found');
      error.statusCode = 404;
      return next(error);
    }

    const caseRecord = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== caseRecord.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    res.json({ case: caseRecord });

  } catch (error) {
    console.error('Get case error:', error);
    next(error);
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
      const error = new Error('Patient not found');
      error.statusCode = 404;
      return next(error);
    }

    if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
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
    next(error);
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
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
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
      const error = new Error('Case not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingCase = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingCase.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Only allow creator or clinic admin to edit
    if (user.role === 'staff' && user.userId !== existingCase.createdBy) {
      const error = new Error('You can only edit cases you created');
      error.statusCode = 403;
      return next(error);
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
    next(error);
  }
});

// Delete case
router.delete('/:patientId/:caseId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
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
      const error = new Error('Case not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingCase = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingCase.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const deleteParams = {
      TableName: 'clinic_patient_cases',
      Key: { caseId, patientId }
    };

    await docClient.send(new DeleteCommand(deleteParams));

    res.json({ message: 'Case deleted successfully' });

  } catch (error) {
    console.error('Delete case error:', error);
    next(error);
  }
});

// Add appointment to case
router.post('/:patientId/:caseId/appointments', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('appointmentId').notEmpty().isUUID(),
  body('appointmentDate').notEmpty().isISO8601(),
  body('type').notEmpty().trim()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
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
      const error = new Error('Case not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingCase = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingCase.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Check if appointment is already added
    const existingAppointments = existingCase.appointments || [];
    if (existingAppointments.some(apt => apt.appointmentId === appointmentId)) {
      const error = new Error('Appointment already added to case');
      error.statusCode = 400;
      return next(error);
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
    next(error);
  }
});

// Remove appointment from case
router.delete('/:patientId/:caseId/appointments/:appointmentId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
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
      const error = new Error('Case not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingCase = result.Item;

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== existingCase.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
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
    next(error);
  }
});

module.exports = router;