const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { authenticate, authorize, authorizeRoleOrPermission, authorizeClinicAccess } = require('../middleware/auth');
const { encryptPHI, decryptPHI } = require('../utils/encryption');
const { addImageDataBatch, addImageData } = require('../utils/imageUtils');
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

      // 🚀 NEW: Add image data to users list (query-based)
      const usersWithImages = await addImageDataBatch(sanitizedUsers, 3600);

      res.json({
        users: usersWithImages,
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

      // 🚀 NEW: Add image data to users list
      const usersWithImages = await addImageDataBatch(sanitizedUsers, 3600);

      res.json({
        users: usersWithImages,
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
router.get('/clinic/:clinicId', authenticate, authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['appointments:read', 'appointments:write']), authorizeClinicAccess, async (req, res, next) => {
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

    // 🚀 NEW: Add image data to clinic users
    const usersWithImages = await addImageDataBatch(sanitizedUsers, 3600);

    res.json({
      users: usersWithImages,
      lastEvaluatedKey: result.LastEvaluatedKey ? 
        Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64') : null,
      count: result.Count
    });

  } catch (error) {
    console.error('Get clinic users error:', error);
    next(error);
  }
});

// Get user preferences
router.get('/preferences', authenticate, async (req, res, next) => {
  try {
    const user = req.user;

    // Get current user with preferences
    const params = {
      TableName: 'clinic_users',
      Key: { userId: user.userId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    const preferences = result.Item.preferences || {
      defaultSOAPTemplate: null,
      theme: 'light',
      language: 'en'
    };

    res.json({ preferences });

  } catch (error) {
    console.error('Get user preferences error:', error);
    next(error);
  }
});

// Update user preferences
router.put('/preferences', [
  authenticate,
  body('defaultSOAPTemplate').optional().isString(),
  body('theme').optional().isIn(['light', 'dark']),
  body('language').optional().isIn(['en', 'es', 'fr', 'ar'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const user = req.user;
    const { defaultSOAPTemplate, theme, language } = req.body;

    // Get current preferences
    const getParams = {
      TableName: 'clinic_users',
      Key: { userId: user.userId }
    };

    const result = await docClient.send(new GetCommand(getParams));
    
    if (!result.Item) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    const currentPreferences = result.Item.preferences || {};

    // If setting a default SOAP template, verify it exists and user has access
    if (defaultSOAPTemplate) {
      const templateParams = {
        TableName: 'clinic_soap_templates',
        Key: { templateId: defaultSOAPTemplate }
      };

      const templateResult = await docClient.send(new GetCommand(templateParams));
      
      if (!templateResult.Item) {
        const error = new Error('SOAP template not found');
        error.statusCode = 404;
        return next(error);
      }

      // Check access to template
      if (user.role !== 'super_admin' && user.clinicId !== templateResult.Item.clinicId) {
        const error = new Error('Access denied to SOAP template');
        error.statusCode = 403;
        return next(error);
      }

      // Staff can only set templates they created or clinic-wide templates
      if (user.role === 'staff' && templateResult.Item.createdBy !== user.userId && !templateResult.Item.isClinicWide) {
        const error = new Error('Access denied to SOAP template');
        error.statusCode = 403;
        return next(error);
      }
    }

    // Update preferences
    const updatedPreferences = {
      ...currentPreferences
    };

    if (defaultSOAPTemplate !== undefined) updatedPreferences.defaultSOAPTemplate = defaultSOAPTemplate;
    if (theme !== undefined) updatedPreferences.theme = theme;
    if (language !== undefined) updatedPreferences.language = language;

    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId: user.userId },
      UpdateExpression: 'SET preferences = :preferences, updatedAt = :now',
      ExpressionAttributeValues: {
        ':preferences': updatedPreferences,
        ':now': new Date().toISOString()
      },
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));

    res.json({
      message: 'User preferences updated successfully',
      preferences: updateResult.Attributes.preferences
    });

  } catch (error) {
    console.error('Update user preferences error:', error);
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

    // 🚀 NEW: Add image data to user profile
    const userWithImage = await addImageData(safeUser, 3600);

    res.json({ user: userWithImage });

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

    // 🚀 NEW: Add image data to updated user response
    const userWithImage = await addImageData(safeUser, 3600);

    res.json({
      message: 'User updated successfully',
      user: userWithImage
    });

  } catch (error) {
    console.error('Update user error:', error);
    next(error);
  }
});

// Update current user's own profile
router.put('/me', [
  authenticate,
  body('firstName').optional().isLength({ min: 1 }).trim(),
  body('lastName').optional().isLength({ min: 1 }).trim(),
  body('phoneNumber').optional().isMobilePhone(),
  body('specialization').optional().isLength({ min: 1 }).trim(),
  body('currentPassword').optional().isLength({ min: 1 }),
  body('newPassword').optional().isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const currentUser = req.user;
    const updateData = req.body;
    const userId = currentUser.userId;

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

    // Handle password change if provided
    if (updateData.currentPassword && updateData.newPassword) {
      const bcrypt = require('bcryptjs');
      const isCurrentPasswordValid = await bcrypt.compare(updateData.currentPassword, existingUser.password);
      
      if (!isCurrentPasswordValid) {
        const error = new Error('Current password is incorrect');
        error.statusCode = 400;
        return next(error);
      }

      // Hash new password
      const saltRounds = 12;
      updateData.password = await bcrypt.hash(updateData.newPassword, saltRounds);
      
      // Remove password fields from update data
      delete updateData.currentPassword;
      delete updateData.newPassword;
    }

    // Prepare update expression
    let updateExpression = 'SET updatedAt = :now';
    let expressionAttributeValues = {
      ':now': new Date().toISOString()
    };
    let expressionAttributeNames = {};

    // Basic fields that users can update themselves
    const allowedFields = ['firstName', 'lastName', 'specialization', 'password'];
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

    // 🚀 NEW: Add image data to updated user response
    const userWithImage = await addImageData(safeUser, 3600);

    res.json({
      message: 'Profile updated successfully',
      user: userWithImage
    });

  } catch (error) {
    console.error('Update profile error:', error);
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

// Get user activity log
router.get('/:userId/activity', authenticate, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10, type, startDate, endDate } = req.query;
    const user = req.user;

    // Authorization check - users can view their own activity, super_admin can view anyone, clinic_admin can view clinic users
    if (user.userId !== userId) {
      if (user.role === 'staff') {
        const error = new Error('Staff members can only view their own activity');
        error.statusCode = 403;
        return next(error);
      }
      
      // For clinic_admin, check if target user is in same clinic
      if (user.role === 'clinic_admin') {
        const targetUserParams = {
          TableName: 'clinic_users',
          Key: { userId }
        };
        const targetUserResult = await docClient.send(new GetCommand(targetUserParams));
        if (!targetUserResult.Item || targetUserResult.Item.clinicId !== user.clinicId) {
          const error = new Error('Access denied - different clinic');
          error.statusCode = 403;
          return next(error);
        }
      }
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let params = {
      TableName: 'user_activity',
      IndexName: 'userId-timestamp-index',
      KeyConditionExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': userId
      },
      ScanIndexForward: false, // Sort by timestamp descending (newest first)
      Limit: limitNum
    };

    // Add type filter if provided
    if (type) {
      params.FilterExpression = '#type = :type';
      params.ExpressionAttributeNames = {
        '#type': 'type'
      };
      params.ExpressionAttributeValues[':type'] = type;
    }

    // Add date range filter if provided
    if (startDate || endDate) {
      const dateFilter = [];
      if (startDate) {
        params.ExpressionAttributeValues[':startDate'] = startDate;
        dateFilter.push('#timestamp >= :startDate');
      }
      if (endDate) {
        params.ExpressionAttributeValues[':endDate'] = endDate;
        dateFilter.push('#timestamp <= :endDate');
      }
      
      const existingFilter = params.FilterExpression || '';
      const newFilter = dateFilter.join(' AND ');
      params.FilterExpression = existingFilter ? `${existingFilter} AND ${newFilter}` : newFilter;
      
      if (!params.ExpressionAttributeNames) {
        params.ExpressionAttributeNames = {};
      }
      params.ExpressionAttributeNames['#timestamp'] = 'timestamp';
    }

    // Handle pagination by scanning through pages
    let allItems = [];
    let lastEvaluatedKey = null;
    let scannedCount = 0;

    do {
      if (lastEvaluatedKey) {
        params.ExclusiveStartKey = lastEvaluatedKey;
      }

      const result = await docClient.send(new QueryCommand(params));
      allItems = allItems.concat(result.Items || []);
      lastEvaluatedKey = result.LastEvaluatedKey;
      scannedCount += result.Count || 0;

      // Stop if we have enough items for pagination
      if (allItems.length >= offset + limitNum) {
        break;
      }
    } while (lastEvaluatedKey && scannedCount < 1000); // Safety limit

    // Apply pagination
    const paginatedItems = allItems.slice(offset, offset + limitNum);

    res.json({
      activities: paginatedItems,
      total: allItems.length,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(allItems.length / limitNum)
    });

  } catch (error) {
    console.error('Get user activity error:', error);
    next(error);
  }
});

// Log user activity
router.post('/:userId/activity', authenticate, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { action, description, type, metadata } = req.body;
    const user = req.user;

    // Authorization check - users can log their own activity, super_admin can log for anyone, clinic_admin can log for clinic users
    if (user.userId !== userId) {
      if (user.role === 'staff') {
        const error = new Error('Staff members can only log their own activity');
        error.statusCode = 403;
        return next(error);
      }
      
      // For clinic_admin, check if target user is in same clinic
      if (user.role === 'clinic_admin') {
        const targetUserParams = {
          TableName: 'clinic_users',
          Key: { userId }
        };
        const targetUserResult = await docClient.send(new GetCommand(targetUserParams));
        if (!targetUserResult.Item || targetUserResult.Item.clinicId !== user.clinicId) {
          const error = new Error('Access denied - different clinic');
          error.statusCode = 403;
          return next(error);
        }
      }
    }

    // Validate required fields
    if (!action || !description || !type) {
      const error = new Error('Missing required fields: action, description, type');
      error.statusCode = 400;
      return next(error);
    }

    const activityId = uuidv4();
    const timestamp = new Date().toISOString();

    const activityData = {
      id: activityId,
      userId: userId,
      action: action,
      description: description,
      type: type, // 'login', 'profile_update', 'appointment', 'patient_interaction', 'system'
      timestamp: timestamp,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      metadata: metadata || {},
      createdBy: user.userId
    };

    const params = {
      TableName: 'user_activity',
      Item: activityData
    };

    await docClient.send(new PutCommand(params));

    res.status(201).json({
      success: true,
      message: 'Activity logged successfully',
      activityId: activityId
    });

  } catch (error) {
    console.error('Log user activity error:', error);
    next(error);
  }
});

module.exports = router;