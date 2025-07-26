const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { authenticate, authorize, authorizeClinicAccess } = require('../middleware/auth');
const { encryptPHI, decryptPHI } = require('../utils/encryption');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get all users (Super Admin only)
router.get('/', authenticate, authorize('super_admin'), async (req, res, next) => {
  try {
    const { limit = 50, lastEvaluatedKey, role, status } = req.query;

    let params = {
      TableName: 'clinic_users',
      Limit: parseInt(limit)
    };

    if (lastEvaluatedKey) {
      params.ExclusiveStartKey = JSON.parse(Buffer.from(lastEvaluatedKey, 'base64').toString());
    }

    if (role) {
      params.IndexName = 'role-index';
      params.KeyConditionExpression = 'role = :role';
      params.ExpressionAttributeValues = {
        ':role': role
      };

      if (status) {
        params.FilterExpression = '#status = :status';
        params.ExpressionAttributeNames = {
          '#status': 'status'
        };
        params.ExpressionAttributeValues[':status'] = status;
      }

      const result = await docClient.send(new QueryCommand(params));
      
      // Remove sensitive data
      const sanitizedUsers = result.Items.map(user => {
        const { password, encryptedData, refreshToken, ...safeUser } = user;
        return safeUser;
      });

      res.json({
        users: sanitizedUsers,
        lastEvaluatedKey: result.LastEvaluatedKey ? 
          Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64') : null,
        count: result.Count
      });
    } else {
      if (status) {
        params.FilterExpression = '#status = :status';
        params.ExpressionAttributeNames = {
          '#status': 'status'
        };
        params.ExpressionAttributeValues = {
          ':status': status
        };
      }

      const result = await docClient.send(new ScanCommand(params));
      
      // Remove sensitive data
      const sanitizedUsers = result.Items.map(user => {
        const { password, encryptedData, refreshToken, ...safeUser } = user;
        return safeUser;
      });

      res.json({
        users: sanitizedUsers,
        lastEvaluatedKey: result.LastEvaluatedKey ? 
          Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64') : null,
        count: result.Count
      });
    }

  } catch (error) {
    console.error('Get users error:', error);
    next(error);
  }
});

// Get users by clinic (Clinic Admin and above)
router.get('/clinic/:clinicId', authenticate, authorize('super_admin', 'clinic_admin'), authorizeClinicAccess, async (req, res, next) => {
  try {
    const { clinicId } = req.params;
    const { limit = 50, lastEvaluatedKey, role } = req.query;

    let params = {
      TableName: 'clinic_users',
      FilterExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': clinicId
      },
      Limit: parseInt(limit)
    };

    if (lastEvaluatedKey) {
      params.ExclusiveStartKey = JSON.parse(Buffer.from(lastEvaluatedKey, 'base64').toString());
    }

    if (role) {
      params.FilterExpression += ' AND #role = :role';
      params.ExpressionAttributeNames = {
        '#role': 'role'
      };
      params.ExpressionAttributeValues[':role'] = role;
    }

    const result = await docClient.send(new ScanCommand(params));
    
    // Remove sensitive data
    const sanitizedUsers = result.Items.map(user => {
      const { password, encryptedData, refreshToken, ...safeUser } = user;
      return safeUser;
    });

    res.json({
      users: sanitizedUsers,
      lastEvaluatedKey: result.LastEvaluatedKey ? 
        Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64') : null,
      count: result.Count
    });

  } catch (error) {
    console.error('Get clinic users error:', error);
    next(error);
  }
});

// Get single user
router.get('/:userId', authenticate, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const currentUser = req.user;

    // Users can only view their own profile unless they're admin
    if (currentUser.userId !== userId && !['super_admin', 'clinic_admin'].includes(currentUser.role)) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const params = {
      TableName: 'clinic_users',
      Key: { userId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    const user = result.Item;

    // Check clinic access for non-super admins
    if (currentUser.role !== 'super_admin' && currentUser.clinicId !== user.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Remove sensitive data
    const { password, encryptedData, refreshToken, ...safeUser } = user;

    res.json({ user: safeUser });

  } catch (error) {
    console.error('Get user error:', error);
    next(error);
  }
});

// Update user
router.put('/:userId', [
  authenticate,
  body('firstName').optional().isLength({ min: 1 }).trim(),
  body('lastName').optional().isLength({ min: 1 }).trim(),
  body('email').optional().isEmail().normalizeEmail(),
  body('role').optional().isIn(['super_admin', 'clinic_admin', 'staff', 'patient']),
  body('status').optional().isIn(['active', 'inactive', 'pending', 'suspended']),
  body('phoneNumber').optional().isMobilePhone(),
  body('clinicId').optional().isUUID()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { userId } = req.params;
    const currentUser = req.user;
    const updateData = req.body;

    // Get existing user
    const params = {
      TableName: 'clinic_users',
      Key: { userId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingUser = result.Item;

    // Permission checks
    const isSelfUpdate = currentUser.userId === userId;
    const isAdmin = ['super_admin', 'clinic_admin'].includes(currentUser.role);
    const isSuperAdmin = currentUser.role === 'super_admin';

    // Users can only update their own basic info unless they're admin
    if (!isSelfUpdate && !isAdmin) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Clinic admins can't update super admins or users from other clinics
    if (!isSuperAdmin && !isSelfUpdate) {
      if (existingUser.role === 'super_admin') {
        const error = new Error('Cannot update super admin');
      error.statusCode = 403;
      return next(error);
      }
      if (currentUser.clinicId !== existingUser.clinicId) {
        const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
      }
    }

    // Role change restrictions
    if (updateData.role && updateData.role !== existingUser.role) {
      if (!isSuperAdmin) {
        const error = new Error('Only super admin can change roles');
      error.statusCode = 403;
      return next(error);
      }
    }

    // Prepare update expression
    let updateExpression = 'SET updatedAt = :now';
    let expressionAttributeValues = {
      ':now': new Date().toISOString()
    };
    let expressionAttributeNames = {};

    // Basic fields
    const allowedFields = ['firstName', 'lastName', 'email', 'role', 'status', 'clinicId'];
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateExpression += `, #${field} = :${field}`;
        expressionAttributeNames[`#${field}`] = field;
        expressionAttributeValues[`:${field}`] = updateData[field];
      }
    });

    // Handle encrypted sensitive data
    if (updateData.phoneNumber !== undefined) {
      const currentDecryptedData = existingUser.encryptedData ? 
        JSON.parse(decryptPHI(existingUser.encryptedData)) : {};
      
      const newSensitiveData = {
        ...currentDecryptedData,
        phoneNumber: updateData.phoneNumber
      };

      updateExpression += ', encryptedData = :encryptedData';
      expressionAttributeValues[':encryptedData'] = encryptPHI(JSON.stringify(newSensitiveData));
    }

    // Perform update
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId },
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: Object.keys(expressionAttributeNames).length > 0 ? 
        expressionAttributeNames : undefined,
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));
    
    // Remove sensitive data from response
    const { password, encryptedData, refreshToken, ...safeUser } = updateResult.Attributes;

    res.json({
      message: 'User updated successfully',
      user: safeUser
    });

  } catch (error) {
    console.error('Update user error:', error);
    next(error);
  }
});

// Approve/reject user (Admin only)
router.patch('/:userId/approval', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('action').isIn(['approve', 'reject']),
  body('reason').optional().isLength({ min: 1 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { userId } = req.params;
    const { action, reason } = req.body;
    const currentUser = req.user;

    // Get user to approve/reject
    const params = {
      TableName: 'clinic_users',
      Key: { userId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    const user = result.Item;

    // Check clinic access for non-super admins
    if (currentUser.role !== 'super_admin' && currentUser.clinicId !== user.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const newStatus = action === 'approve' ? 'active' : 'rejected';
    const now = new Date().toISOString();

    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId },
      UpdateExpression: 'SET #status = :status, updatedAt = :now, approvedBy = :approvedBy, approvalDate = :approvalDate',
      ExpressionAttributeNames: {
        '#status': 'status'
      },
      ExpressionAttributeValues: {
        ':status': newStatus,
        ':now': now,
        ':approvedBy': currentUser.userId,
        ':approvalDate': now
      }
    };

    if (reason) {
      updateParams.UpdateExpression += ', approvalReason = :reason';
      updateParams.ExpressionAttributeValues[':reason'] = reason;
    }

    await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: `User ${action}d successfully`,
      userId,
      newStatus
    });

  } catch (error) {
    console.error('User approval error:', error);
    next(error);
  }
});

// Delete/deactivate user (Admin only)
router.delete('/:userId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    const { userId } = req.params;
    const currentUser = req.user;
    const { permanent = false } = req.query;

    // Get user to delete
    const params = {
      TableName: 'clinic_users',
      Key: { userId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    const user = result.Item;

    // Check clinic access for non-super admins
    if (currentUser.role !== 'super_admin' && currentUser.clinicId !== user.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Prevent self-deletion
    if (userId === currentUser.userId) {
      const error = new Error('Cannot delete your own account');
      error.statusCode = 400;
      return next(error);
    }

    // For GDPR/HIPAA compliance, we typically deactivate rather than permanently delete
    if (permanent === 'true' && currentUser.role === 'super_admin') {
      // Permanent deletion (use with caution)
      await docClient.send(new DeleteCommand(params));
      res.json({ message: 'User permanently deleted' });
    } else {
      // Soft delete - deactivate account
      const updateParams = {
        TableName: 'clinic_users',
        Key: { userId },
        UpdateExpression: 'SET #status = :status, updatedAt = :now, deactivatedBy = :deactivatedBy, deactivatedAt = :deactivatedAt, refreshToken = :null',
        ExpressionAttributeNames: {
          '#status': 'status'
        },
        ExpressionAttributeValues: {
          ':status': 'inactive',
          ':now': new Date().toISOString(),
          ':deactivatedBy': currentUser.userId,
          ':deactivatedAt': new Date().toISOString(),
          ':null': null
        }
      };

      await docClient.send(new UpdateCommand(updateParams));
      res.json({ message: 'User deactivated successfully' });
    }

  } catch (error) {
    console.error('Delete user error:', error);
    next(error);
  }
});

module.exports = router;