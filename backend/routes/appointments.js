const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize, authorizeClinicAccess, authorizePatientAccess } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Create appointment
router.post('/', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff', 'patient'),
  body('patientId').isUUID(),
  body('staffId').isUUID(),
  body('clinicId').isUUID(),
  body('appointmentDate').isISO8601(),
  body('duration').isInt({ min: 15, max: 480 }),
  body('type').isIn(['consultation', 'checkup', 'procedure', 'follow-up']),
  body('notes').optional().isLength({ max: 1000 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { patientId, staffId, clinicId, appointmentDate, duration, type, notes } = req.body;
    const appointmentId = uuidv4();
    const now = new Date().toISOString();

    // Patients can only book appointments for themselves
    if (req.user.role === 'patient' && req.user.userId !== patientId) {
      return res.status(403).json({ error: 'Patients can only book appointments for themselves' });
    }

    // Check clinic authorization
    if (req.user.role !== 'super_admin' && req.user.clinicId !== clinicId) {
      return res.status(403).json({ error: 'Access denied to this clinic' });
    }

    const appointment = {
      appointmentId,
      patientId,
      staffId,
      clinicId,
      appointmentDate,
      duration,
      type,
      notes: notes || '',
      status: 'scheduled',
      createdAt: now,
      updatedAt: now,
      createdBy: req.user.userId
    };

    const params = {
      TableName: 'clinic_appointments',
      Item: appointment
    };

    await docClient.send(new PutCommand(params));

    res.status(201).json({
      message: 'Appointment created successfully',
      appointment
    });

  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ error: 'Failed to create appointment' });
  }
});

// Get appointments
router.get('/', authenticate, async (req, res) => {
  try {
    const { clinicId, patientId, staffId, date, startDate, endDate, limit = 50 } = req.query;
    const user = req.user;

    let params = {
      TableName: 'clinic_appointments',
      Limit: parseInt(limit)
    };

    if (clinicId) {
      // Clinic-based query
      if (user.role !== 'super_admin' && user.clinicId !== clinicId) {
        return res.status(403).json({ error: 'Access denied to this clinic' });
      }

      params.IndexName = 'clinic-appointments-index';
      params.KeyConditionExpression = 'clinicId = :clinicId';
      params.ExpressionAttributeValues = { ':clinicId': clinicId };

      if (date) {
        params.KeyConditionExpression += ' AND begins_with(appointmentDate, :date)';
        params.ExpressionAttributeValues[':date'] = date;
      } else if (startDate && endDate) {
        params.KeyConditionExpression += ' AND appointmentDate BETWEEN :startDate AND :endDate';
        params.ExpressionAttributeValues[':startDate'] = startDate;
        params.ExpressionAttributeValues[':endDate'] = endDate + 'T23:59:59.999Z';
      }
    } else if (patientId) {
      // Patient can only see their own appointments
      if (user.role === 'patient' && user.userId !== patientId) {
        return res.status(403).json({ error: 'Access denied' });
      }

      params.IndexName = 'patient-appointments-index';
      params.KeyConditionExpression = 'patientId = :patientId';
      params.ExpressionAttributeValues = { ':patientId': patientId };

      if (startDate && endDate) {
        params.KeyConditionExpression += ' AND appointmentDate BETWEEN :startDate AND :endDate';
        params.ExpressionAttributeValues[':startDate'] = startDate;
        params.ExpressionAttributeValues[':endDate'] = endDate + 'T23:59:59.999Z';
      }
    } else if (staffId) {
      // Staff can see their own appointments
      if (user.role === 'staff' && user.userId !== staffId) {
        return res.status(403).json({ error: 'Access denied' });
      }

      params.IndexName = 'staff-appointments-index';
      params.KeyConditionExpression = 'staffId = :staffId';
      params.ExpressionAttributeValues = { ':staffId': staffId };

      if (startDate && endDate) {
        params.KeyConditionExpression += ' AND appointmentDate BETWEEN :startDate AND :endDate';
        params.ExpressionAttributeValues[':startDate'] = startDate;
        params.ExpressionAttributeValues[':endDate'] = endDate + 'T23:59:59.999Z';
      }
    } else {
      // Default: get appointments based on user role
      if (user.role === 'patient') {
        params.IndexName = 'patient-appointments-index';
        params.KeyConditionExpression = 'patientId = :patientId';
        params.ExpressionAttributeValues = { ':patientId': user.userId };
      } else if (user.role === 'staff') {
        params.IndexName = 'staff-appointments-index';
        params.KeyConditionExpression = 'staffId = :staffId';
        params.ExpressionAttributeValues = { ':staffId': user.userId };
      } else {
        // Admin users - get clinic appointments
        params.IndexName = 'clinic-appointments-index';
        params.KeyConditionExpression = 'clinicId = :clinicId';
        params.ExpressionAttributeValues = { ':clinicId': user.clinicId };
      }

      if (startDate && endDate) {
        params.KeyConditionExpression += ' AND appointmentDate BETWEEN :startDate AND :endDate';
        params.ExpressionAttributeValues[':startDate'] = startDate;
        params.ExpressionAttributeValues[':endDate'] = endDate + 'T23:59:59.999Z';
      }
    }

    const result = await docClient.send(new QueryCommand(params));

    res.json({
      appointments: result.Items,
      count: result.Count
    });

  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({ error: 'Failed to retrieve appointments' });
  }
});

// Update appointment
router.put('/:appointmentId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('status').optional().isIn(['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show']),
  body('notes').optional().isLength({ max: 1000 }),
  body('diagnosis').optional().isLength({ max: 2000 }),
  body('medications').optional().isLength({ max: 1000 }),
  body('followUpRequired').optional().isBoolean(),
  body('completedAt').optional().isISO8601()
], async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const updateData = req.body;

    // Get existing appointment
    const params = {
      TableName: 'clinic_appointments',
      Key: { appointmentId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    const appointment = result.Item;

    // Check authorization
    if (req.user.role !== 'super_admin' && req.user.clinicId !== appointment.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Build update expression
    let updateExpression = 'SET updatedAt = :now, updatedBy = :updatedBy';
    let expressionAttributeValues = {
      ':now': new Date().toISOString(),
      ':updatedBy': req.user.userId
    };

    if (updateData.status) {
      updateExpression += ', #status = :status';
      expressionAttributeValues[':status'] = updateData.status;
    }

    if (updateData.notes !== undefined) {
      updateExpression += ', notes = :notes';
      expressionAttributeValues[':notes'] = updateData.notes;
    }

    if (updateData.diagnosis !== undefined) {
      updateExpression += ', diagnosis = :diagnosis';
      expressionAttributeValues[':diagnosis'] = updateData.diagnosis;
    }

    if (updateData.medications !== undefined) {
      updateExpression += ', medications = :medications';
      expressionAttributeValues[':medications'] = updateData.medications;
    }

    if (updateData.followUpRequired !== undefined) {
      updateExpression += ', followUpRequired = :followUpRequired';
      expressionAttributeValues[':followUpRequired'] = updateData.followUpRequired;
    }

    if (updateData.completedAt) {
      updateExpression += ', completedAt = :completedAt';
      expressionAttributeValues[':completedAt'] = updateData.completedAt;
    }

    const updateParams = {
      TableName: 'clinic_appointments',
      Key: { appointmentId },
      UpdateExpression: updateExpression,
      ExpressionAttributeNames: updateData.status ? { '#status': 'status' } : undefined,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'Appointment updated successfully',
      appointment: updateResult.Attributes
    });

  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({ error: 'Failed to update appointment' });
  }
});

module.exports = router;