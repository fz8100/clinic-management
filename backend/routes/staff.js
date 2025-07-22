const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { encryptPHI } = require('../utils/encryption');
const { generatePassword, generateUsername } = require('../utils/passwordGenerator');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get staff members with search
router.get('/', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res) => {
  try {
    const { search, clinicId, limit = 50 } = req.query;
    const user = req.user;
    
    // Determine which clinic to query
    const targetClinicId = user.role === 'super_admin' ? (clinicId || user.clinicId) : user.clinicId;
    
    let params = {
      TableName: 'clinic_users',
      IndexName: 'role-index',
      KeyConditionExpression: 'role = :role',
      ExpressionAttributeValues: {
        ':role': 'staff'
      },
      Limit: parseInt(limit)
    };

    // Add clinic filter
    if (targetClinicId) {
      params.FilterExpression = 'clinicId = :clinicId';
      params.ExpressionAttributeValues[':clinicId'] = targetClinicId;
    }

    const result = await docClient.send(new QueryCommand(params));
    let staff = result.Items.map(({ password, encryptedData, refreshToken, ...user }) => user);
    
    // Apply search filter if provided
    if (search && search.trim()) {
      const searchTerm = search.toLowerCase().trim();
      staff = staff.filter(member => 
        member.firstName.toLowerCase().includes(searchTerm) ||
        member.lastName.toLowerCase().includes(searchTerm) ||
        member.email.toLowerCase().includes(searchTerm) ||
        member.userId.toLowerCase().includes(searchTerm) ||
        `${member.firstName} ${member.lastName}`.toLowerCase().includes(searchTerm)
      );
    }
    
    res.json({ 
      staff,
      count: staff.length 
    });
  } catch (error) {
    console.error('Get staff error:', error);
    res.status(500).json({ error: 'Failed to retrieve staff' });
  }
});

// Get single staff member
router.get('/:staffId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res) => {
  try {
    const { staffId } = req.params;
    const user = req.user;

    const params = {
      TableName: 'clinic_users',
      Key: { userId: staffId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    const staff = result.Item;
    
    // Check if user is staff role
    if (staff.role !== 'staff') {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== staff.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Remove sensitive data
    const { password, refreshToken, ...safeStaff } = staff;

    res.json({ staff: safeStaff });

  } catch (error) {
    console.error('Get staff member error:', error);
    res.status(500).json({ error: 'Failed to retrieve staff member' });
  }
});

// Create new staff member
router.post('/', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('firstName').notEmpty().trim().isLength({ min: 1, max: 50 }),
  body('lastName').notEmpty().trim().isLength({ min: 1, max: 50 }),
  body('email').isEmail().normalizeEmail(),
  body('phoneNumber').optional().isMobilePhone(),
  body('specialization').optional().trim().isLength({ max: 100 }),
  body('department').optional().trim().isLength({ max: 50 }),
  body('role').optional().isIn(['staff']),
  body('bio').optional().trim().isLength({ max: 500 }),
  body('clinicId').optional().isUUID(),
  body('username').optional().trim().isLength({ min: 3, max: 50 }),
  body('password').optional().trim().isLength({ min: 8 }),
  body('generateCredentials').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { 
      firstName, 
      lastName, 
      email, 
      phoneNumber, 
      specialization, 
      department,
      role = 'staff',
      bio,
      clinicId: requestedClinicId,
      username: providedUsername,
      password: providedPassword,
      generateCredentials = true 
    } = req.body;
    const user = req.user;

    // Check if email already exists
    const existingUserParams = {
      TableName: 'clinic_users',
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: { ':email': email }
    };

    const existingUserResult = await docClient.send(new QueryCommand(existingUserParams));
    if (existingUserResult.Items.length > 0) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const staffId = uuidv4();
    const now = new Date().toISOString();
    
    // Determine clinic ID - use requested clinicId if super_admin, otherwise use user's clinicId
    const finalClinicId = user.role === 'super_admin' ? (requestedClinicId || user.clinicId) : user.clinicId;
    
    // Generate credentials if requested
    let generatedUsername, generatedPassword, hashedPassword;
    if (generateCredentials) {
      generatedUsername = providedUsername || generateUsername(firstName, lastName);
      generatedPassword = providedPassword || generatePassword();
      hashedPassword = await bcrypt.hash(generatedPassword, 12);
    }

    // Prepare encrypted sensitive data
    const sensitiveData = {
      phoneNumber: phoneNumber || '',
      specialization: specialization || '',
      department: department || '',
      bio: bio || ''
    };

    const staff = {
      userId: staffId,
      firstName,
      lastName,
      email,
      role: role || 'staff',
      status: 'active',
      clinicId: finalClinicId,
      encryptedData: encryptPHI(JSON.stringify(sensitiveData)),
      createdAt: now,
      updatedAt: now,
      createdBy: user.userId
    };

    if (generateCredentials) {
      staff.password = hashedPassword;
    }

    const params = {
      TableName: 'clinic_users',
      Item: staff
    };

    await docClient.send(new PutCommand(params));

    // Prepare response (exclude sensitive data)
    const { password, encryptedData, ...safeStaff } = staff;
    const response = {
      message: 'Staff member created successfully',
      staff: safeStaff
    };

    if (generateCredentials && generatedUsername && generatedPassword) {
      response.credentials = {
        username: generatedUsername,
        password: generatedPassword
      };
    }

    res.status(201).json(response);

  } catch (error) {
    console.error('Create staff error:', error);
    res.status(500).json({ error: 'Failed to create staff member' });
  }
});

// Update staff member
router.put('/:staffId', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('firstName').optional().trim().isLength({ min: 1, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 1, max: 50 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('phoneNumber').optional().isMobilePhone(),
  body('specialization').optional().trim().isLength({ max: 100 }),
  body('department').optional().trim().isLength({ max: 50 }),
  body('status').optional().isIn(['active', 'inactive', 'suspended'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { staffId } = req.params;
    const updateData = req.body;
    const user = req.user;

    // Get existing staff member
    const params = {
      TableName: 'clinic_users',
      Key: { userId: staffId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    const existingStaff = result.Item;
    
    // Check if user is staff role
    if (existingStaff.role !== 'staff') {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== existingStaff.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check email uniqueness if email is being updated
    if (updateData.email && updateData.email !== existingStaff.email) {
      const existingEmailParams = {
        TableName: 'clinic_users',
        IndexName: 'email-index',
        KeyConditionExpression: 'email = :email',
        ExpressionAttributeValues: { ':email': updateData.email }
      };

      const existingEmailResult = await docClient.send(new QueryCommand(existingEmailParams));
      if (existingEmailResult.Items.length > 0) {
        return res.status(400).json({ error: 'Email already exists' });
      }
    }

    // Prepare update expression
    let updateExpression = 'SET updatedAt = :now';
    let expressionAttributeValues = {
      ':now': new Date().toISOString()
    };
    let expressionAttributeNames = {};

    // Basic fields
    const basicFields = ['firstName', 'lastName', 'email', 'status'];
    basicFields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateExpression += `, #${field} = :${field}`;
        expressionAttributeNames[`#${field}`] = field;
        expressionAttributeValues[`:${field}`] = updateData[field];
      }
    });

    // Handle encrypted sensitive data
    const sensitiveFields = ['phoneNumber', 'specialization', 'department'];
    const hasSensitiveUpdates = sensitiveFields.some(field => updateData[field] !== undefined);
    
    if (hasSensitiveUpdates) {
      const currentSensitiveData = existingStaff.encryptedData ? 
        JSON.parse(require('../utils/encryption').decryptPHI(existingStaff.encryptedData)) : {};
      
      const newSensitiveData = { ...currentSensitiveData };
      sensitiveFields.forEach(field => {
        if (updateData[field] !== undefined) {
          newSensitiveData[field] = updateData[field];
        }
      });

      updateExpression += ', encryptedData = :encryptedData';
      expressionAttributeValues[':encryptedData'] = encryptPHI(JSON.stringify(newSensitiveData));
    }

    // Perform update
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId: staffId },
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: Object.keys(expressionAttributeNames).length > 0 ? 
        expressionAttributeNames : undefined,
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));
    
    // Remove sensitive data from response
    const { password, encryptedData, refreshToken, ...safeStaff } = updateResult.Attributes;

    res.json({
      message: 'Staff member updated successfully',
      staff: safeStaff
    });

  } catch (error) {
    console.error('Update staff error:', error);
    res.status(500).json({ error: 'Failed to update staff member' });
  }
});

// Delete staff member (soft delete)
router.delete('/:staffId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res) => {
  try {
    const { staffId } = req.params;
    const user = req.user;

    // Get staff member
    const params = {
      TableName: 'clinic_users',
      Key: { userId: staffId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    const staff = result.Item;
    
    // Check if user is staff role
    if (staff.role !== 'staff') {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== staff.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Soft delete - deactivate account
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId: staffId },
      UpdateExpression: 'SET #status = :status, updatedAt = :now, deactivatedBy = :deactivatedBy, deactivatedAt = :deactivatedAt, refreshToken = :null',
      ExpressionAttributeNames: {
        '#status': 'status'
      },
      ExpressionAttributeValues: {
        ':status': 'inactive',
        ':now': new Date().toISOString(),
        ':deactivatedBy': user.userId,
        ':deactivatedAt': new Date().toISOString(),
        ':null': null
      }
    };

    await docClient.send(new UpdateCommand(updateParams));
    res.json({ message: 'Staff member removed successfully' });

  } catch (error) {
    console.error('Delete staff error:', error);
    res.status(500).json({ error: 'Failed to remove staff member' });
  }
});

module.exports = router;