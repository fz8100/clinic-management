const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get recalls for a patient
router.get('/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { status, type } = req.query;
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

    let params = {
      TableName: 'clinic_patient_recalls',
      IndexName: 'patient-recalls-index',
      KeyConditionExpression: 'patientId = :patientId',
      ExpressionAttributeValues: {
        ':patientId': patientId
      },
      ScanIndexForward: false
    };

    const result = await docClient.send(new QueryCommand(params));
    let recalls = result.Items || [];

    // Apply filters if provided
    if (status) {
      recalls = recalls.filter(recall => recall.status === status);
    }
    if (type) {
      recalls = recalls.filter(recall => recall.type === type);
    }

    res.json({
      recalls,
      count: recalls.length
    });

  } catch (error) {
    console.error('Get patient recalls error:', error);
    next(error);
  }
});

// Create new recall
router.post('/:patientId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('title').notEmpty().trim().isLength({ min: 1, max: 200 }),
  body('type').isIn(['checkup', 'followup', 'vaccination', 'screening']),
  body('dueDate').isISO8601(),
  body('priority').isIn(['low', 'medium', 'high']),
  body('description').optional().trim().isLength({ max: 1000 })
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
    const { title, type, dueDate, priority, description } = req.body;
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

    const recallId = uuidv4();
    const now = new Date().toISOString();

    const recall = {
      recallId,
      patientId,
      clinicId: patientResult.Item.clinicId,
      title,
      type,
      description: description || '',
      dueDate,
      status: 'pending',
      priority,
      createdAt: now,
      updatedAt: now,
      createdBy: user.userId,
      lastNotified: null,
      notificationCount: 0
    };

    const params = {
      TableName: 'clinic_patient_recalls',
      Item: recall
    };

    await docClient.send(new PutCommand(params));

    res.status(201).json({
      message: 'Recall created successfully',
      recall
    });

  } catch (error) {
    console.error('Create recall error:', error);
    next(error);
  }
});

// Update recall
router.put('/:patientId/:recallId', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff'),
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('type').optional().isIn(['checkup', 'followup', 'vaccination', 'screening']),
  body('dueDate').optional().isISO8601(),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('status').optional().isIn(['pending', 'overdue', 'scheduled', 'completed', 'cancelled']),
  body('description').optional().trim().isLength({ max: 1000 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { patientId, recallId } = req.params;
    const updateData = req.body;
    const user = req.user;

    // Get existing recall
    const params = {
      TableName: 'clinic_patient_recalls',
      Key: { recallId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Recall not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingRecall = result.Item;

    if (user.role !== 'super_admin' && user.clinicId !== existingRecall.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Only allow creator or clinic admin to edit
    if (user.role === 'staff' && user.userId !== existingRecall.createdBy) {
      const error = new Error('You can only edit recalls you created');
      error.statusCode = 403;
      return next(error);
    }

    // Prepare update expression
    let updateExpression = 'SET updatedAt = :now';
    let expressionAttributeValues = {
      ':now': new Date().toISOString()
    };

    const fields = ['title', 'type', 'dueDate', 'priority', 'status', 'description'];
    fields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateExpression += `, ${field} = :${field}`;
        expressionAttributeValues[`:${field}`] = updateData[field];
      }
    });

    const updateParams = {
      TableName: 'clinic_patient_recalls',
      Key: { recallId, patientId },
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'Recall updated successfully',
      recall: updateResult.Attributes
    });

  } catch (error) {
    console.error('Update recall error:', error);
    next(error);
  }
});

// Delete recall
router.delete('/:patientId/:recallId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    const { patientId, recallId } = req.params;
    const user = req.user;

    // Get existing recall
    const params = {
      TableName: 'clinic_patient_recalls',
      Key: { recallId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Recall not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingRecall = result.Item;

    if (user.role !== 'super_admin' && user.clinicId !== existingRecall.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const deleteParams = {
      TableName: 'clinic_patient_recalls',
      Key: { recallId, patientId }
    };

    await docClient.send(new DeleteCommand(deleteParams));

    res.json({ message: 'Recall deleted successfully' });

  } catch (error) {
    console.error('Delete recall error:', error);
    next(error);
  }
});

// Send notification for recall
router.post('/:patientId/:recallId/notify', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { patientId, recallId } = req.params;
    const user = req.user;

    // Get existing recall
    const params = {
      TableName: 'clinic_patient_recalls',
      Key: { recallId, patientId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Recall not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingRecall = result.Item;

    if (user.role !== 'super_admin' && user.clinicId !== existingRecall.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Update recall with notification info
    const now = new Date().toISOString();
    const updateParams = {
      TableName: 'clinic_patient_recalls',
      Key: { recallId, patientId },
      UpdateExpression: 'SET lastNotified = :now, notificationCount = if_not_exists(notificationCount, :zero) + :one, notifiedBy = :notifiedBy',
      ExpressionAttributeValues: {
        ':now': now,
        ':zero': 0,
        ':one': 1,
        ':notifiedBy': user.userId
      },
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'Notification sent successfully',
      recall: updateResult.Attributes
    });

  } catch (error) {
    console.error('Send recall notification error:', error);
    next(error);
  }
});

module.exports = router;