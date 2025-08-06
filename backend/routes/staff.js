const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { encryptPHI } = require('../utils/encryption');
const { generatePassword, generateUsername } = require('../utils/passwordGenerator');
const { addImageDataBatch, addImageData } = require('../utils/imageUtils');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get staff members with search and pagination
router.get('/', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    const { 
      search, 
      clinicId, 
      limit = 10, 
      page = 1,
      sortBy = 'status'
    } = req.query;
    const user = req.user;
    
    // Determine which clinic to query
    const targetClinicId = user.role === 'super_admin' ? (clinicId || user.clinicId) : user.clinicId;
    
    let params = {
      TableName: 'clinic_users',
      IndexName: 'role-index',
      KeyConditionExpression: '#role = :role',
      ExpressionAttributeNames: {
        '#role': 'role'
      },
      ExpressionAttributeValues: {
        ':role': 'staff'
      }
    };

    // Add clinic filter
    if (targetClinicId) {
      params.FilterExpression = 'clinicId = :clinicId';
      params.ExpressionAttributeValues[':clinicId'] = targetClinicId;
    }

    // Query all staff first (we'll handle pagination in memory for simplicity)
    const result = await docClient.send(new QueryCommand(params));
    let staff = result.Items.map(({ password, refreshToken, ...user }) => {
      // Decrypt sensitive data for display
      if (user.encryptedData) {
        try {
          const sensitiveData = JSON.parse(
            require('../utils/encryption').decryptPHI(user.encryptedData)
          );
          return {
            ...user,
            phoneNumber: sensitiveData.phoneNumber || "",
            specialization: sensitiveData.specialization || "",
            department: sensitiveData.department || "",
            staffRole: sensitiveData.staffRole || "",
            bio: sensitiveData.bio || "",
            encryptedData: undefined, // Remove encrypted data from response
          };
        } catch (error) {
          console.error("Error decrypting staff data:", error);
          // Return staff with default values if decryption fails
          return {
            ...user,
            phoneNumber: "",
            specialization: "",
            department: "",
            staffRole: "",
            bio: "",
            encryptedData: undefined,
          };
        }
      }
      return {
        ...user,
        phoneNumber: "",
        specialization: "",
        department: "",
        staffRole: "",
        bio: "",
        encryptedData: undefined,
      };
    });
    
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
    
    // Sort staff - active first, then by name
    staff.sort((a, b) => {
      if (sortBy === 'status') {
        // Active staff first
        if (a.status === 'active' && b.status !== 'active') return -1;
        if (a.status !== 'active' && b.status === 'active') return 1;
        // Then sort by last name, first name
        const aName = `${a.lastName} ${a.firstName}`.toLowerCase();
        const bName = `${b.lastName} ${b.firstName}`.toLowerCase();
        return aName.localeCompare(bName);
      }
      return 0;
    });
    
    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    const totalItems = staff.length;
    const totalPages = Math.ceil(totalItems / limitNum);
    const paginatedStaff = staff.slice(startIndex, endIndex);

    // 🚀 NEW: Add image data to paginated staff members
    const staffWithImages = await addImageDataBatch(paginatedStaff, 3600);
    
    res.json({ 
      staff: staffWithImages,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalItems,
        itemsPerPage: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPreviousPage: pageNum > 1
      }
    });
  } catch (error) {
    console.error('Get staff error:', error);
    next(error);
  }
});

// Get single staff member
router.get('/:staffId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    const { staffId } = req.params;
    const user = req.user;

    const params = {
      TableName: 'clinic_users',
      Key: { userId: staffId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      const error = new Error('Staff member not found');
      error.statusCode = 404;
      return next(error);
    }

    const staff = result.Item;
    
    // Check if user is staff role
    if (staff.role !== 'staff') {
      const error = new Error('Staff member not found');
      error.statusCode = 404;
      return next(error);
    }

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== staff.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Decrypt sensitive data and remove password/refreshToken
    const { password, refreshToken, ...staffData } = staff;
    
    let safeStaff = { ...staffData };
    if (staffData.encryptedData) {
      try {
        const sensitiveData = JSON.parse(
          require('../utils/encryption').decryptPHI(staffData.encryptedData)
        );
        safeStaff = {
          ...staffData,
          phoneNumber: sensitiveData.phoneNumber || "",
          specialization: sensitiveData.specialization || "",
          department: sensitiveData.department || "",
          staffRole: sensitiveData.staffRole || "",
          bio: sensitiveData.bio || "",
          encryptedData: undefined,
        };
      } catch (error) {
        console.error("Error decrypting staff data:", error);
        safeStaff = {
          ...staffData,
          phoneNumber: "",
          specialization: "",
          department: "",
          staffRole: "",
          bio: "",
          encryptedData: undefined,
        };
      }
    } else {
      safeStaff = {
        ...staffData,
        phoneNumber: "",
        specialization: "",
        department: "",
        staffRole: "",
        bio: "",
        encryptedData: undefined,
      };
    }

    // 🚀 NEW: Add image data to single staff member
    const staffWithImage = await addImageData(safeStaff, 3600);

    res.json({ staff: staffWithImage });

  } catch (error) {
    console.error('Get staff member error:', error);
    next(error);
  }
});

// Create new staff member
router.post('/', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('firstName').notEmpty().trim().isLength({ min: 1, max: 50 }),
  body('lastName').notEmpty().trim().isLength({ min: 1, max: 50 }),
  body('email').isEmail().normalizeEmail(),
  body('phoneNumber').optional().custom((value) => {
    // Allow empty string or valid phone number formats
    if (!value || value === '') return true;
    // Remove non-digit characters for validation
    const cleanPhone = value.replace(/\D/g, '');
    // Check if it has at least 10 digits (US format)
    if (cleanPhone.length < 10) {
      throw new Error('Phone number must have at least 10 digits');
    }
    return true;
  }),
  body('specialization').optional().trim().isLength({ max: 100 }),
  body('department').optional().trim().isLength({ max: 50 }),
  body('role').optional().isIn(['staff']),
  body('staffRole').optional().isIn(['Doctor', 'Nurse', 'Medical Staff', 'Non medical staff']),
  body('bio').optional().trim().isLength({ max: 500 }),
  body('clinicId').optional().custom((value) => {
    // Allow empty string or valid UUID
    if (!value || value === '') return true;
    // Basic UUID format check
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(value)) {
      throw new Error('Clinic ID must be a valid UUID format');
    }
    return true;
  }),
  body('username').optional().trim().isLength({ min: 3, max: 50 }),
  body('password').optional().trim().isLength({ min: 8 }),
  body('generateCredentials').optional().isBoolean()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorDetails = errors.array();
      console.log('Staff creation validation errors:', errorDetails);
      console.log('Request body:', req.body);
      
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errorDetails;
      return next(error);
    }

    const { 
      firstName, 
      lastName, 
      email, 
      phoneNumber, 
      specialization, 
      department,
      role = 'staff',
      staffRole,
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
      const error = new Error('Email already exists');
      error.statusCode = 400;
      return next(error);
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
      staffRole: staffRole || '',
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
      permissions: [], // Default empty permissions for new staff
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
    next(error);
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
  body('staffRole').optional().isIn(['Doctor', 'Nurse', 'Medical Staff', 'Non medical staff']),
  body('status').optional().isIn(['active', 'inactive', 'suspended']),
  body('permissions').optional().isArray()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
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
      const error = new Error('Staff member not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingStaff = result.Item;
    
    // Check if user is staff role
    if (existingStaff.role !== 'staff') {
      const error = new Error('Staff member not found');
      error.statusCode = 404;
      return next(error);
    }

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== existingStaff.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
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
        const error = new Error('Email already exists');
      error.statusCode = 400;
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
    const basicFields = ['firstName', 'lastName', 'email', 'status', 'permissions'];
    basicFields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateExpression += `, #${field} = :${field}`;
        expressionAttributeNames[`#${field}`] = field;
        expressionAttributeValues[`:${field}`] = updateData[field];
      }
    });

    // Handle encrypted sensitive data
    const sensitiveFields = ['phoneNumber', 'specialization', 'department', 'staffRole'];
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
    next(error);
  }
});

// Delete staff member (soft delete)
router.delete('/:staffId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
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
      const error = new Error('Staff member not found');
      error.statusCode = 404;
      return next(error);
    }

    const staff = result.Item;
    
    // Check if user is staff role
    if (staff.role !== 'staff') {
      const error = new Error('Staff member not found');
      error.statusCode = 404;
      return next(error);
    }

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== staff.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Soft delete - deactivate account
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId: staffId },
      UpdateExpression: 'SET #status = :status, #updatedAt = :now, #deactivatedBy = :deactivatedBy, #deactivatedAt = :deactivatedAt, #refreshToken = :null',
      ExpressionAttributeNames: {
        '#status': 'status',
        '#updatedAt': 'updatedAt',
        '#deactivatedBy': 'deactivatedBy', 
        '#deactivatedAt': 'deactivatedAt',
        '#refreshToken': 'refreshToken'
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
    next(error);
  }
});

// Get available permissions
router.get('/permissions/available', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    // Define available permissions grouped by module
    const availablePermissions = {
      patients: [
        { key: 'patients:read', name: 'View Patients', description: 'View patient information and records' },
        { key: 'patients:write', name: 'Manage Patients', description: 'Create, edit, and update patient information' }
      ],
      appointments: [
        { key: 'appointments:read', name: 'View Appointments', description: 'View appointment schedules and details' },
        { key: 'appointments:write', name: 'Manage Appointments', description: 'Create, edit, and cancel appointments' }
      ],
      inventory: [
        { key: 'inventory:read', name: 'View Inventory', description: 'View inventory items and stock levels' },
        { key: 'inventory:write', name: 'Update Inventory', description: 'Add, edit, update, and manage inventory items' }
      ],
      invoices: [
        { key: 'invoices:read', name: 'View Invoices', description: 'View billing and invoice information' },
        { key: 'invoices:write', name: 'Manage Invoices', description: 'Create, edit, and process invoices' },
        { key: 'invoices:complete', name: 'Complete Invoice Management', description: 'Full invoice operations including send, approve, and delete' }
      ],
      payments: [
        { key: 'payments:read', name: 'View Payments', description: 'View payment records and transactions' },
        { key: 'payments:write', name: 'Process Payments', description: 'Record and process payments' },
        { key: 'payments:complete', name: 'Complete Payments Module', description: 'Full payment operations including refunds, adjustments, and reports' }
      ],
      expenses: [
        { key: 'expenses:read', name: 'View Expenses', description: 'View clinic expenses and reports' },
        { key: 'expenses:write', name: 'Manage Expenses', description: 'Add and manage clinic expenses' }
      ]
    };

    res.json({ availablePermissions });
  } catch (error) {
    console.error('Get available permissions error:', error);
    next(error);
  }
});

// Update staff permissions
router.put('/:staffId/permissions', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('permissions').isArray().withMessage('Permissions must be an array')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { staffId } = req.params;
    const { permissions } = req.body;
    const user = req.user;

    // Get existing staff member
    const params = {
      TableName: 'clinic_users',
      Key: { userId: staffId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Staff member not found');
      error.statusCode = 404;
      return next(error);
    }

    const existingStaff = result.Item;
    
    // Check if user is staff role
    if (existingStaff.role !== 'staff') {
      const error = new Error('Can only update permissions for staff members');
      error.statusCode = 400;
      return next(error);
    }

    // Check clinic access for non-super admins
    if (user.role !== 'super_admin' && user.clinicId !== existingStaff.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Define valid permissions for validation
    const validPermissions = [
      'patients:read', 'patients:write',
      'appointments:read', 'appointments:write',
      'inventory:read', 'inventory:write',
      'invoices:read', 'invoices:write', 'invoices:complete',
      'payments:read', 'payments:write', 'payments:complete',
      'expenses:read', 'expenses:write'
    ];

    // Validate permissions
    const invalidPermissions = permissions.filter(perm => !validPermissions.includes(perm));
    if (invalidPermissions.length > 0) {
      const error = new Error(`Invalid permissions: ${invalidPermissions.join(', ')}`);
      error.statusCode = 400;
      return next(error);
    }

    // Update permissions
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId: staffId },
      UpdateExpression: 'SET #permissions = :permissions, updatedAt = :now',
      ExpressionAttributeNames: {
        '#permissions': 'permissions'
      },
      ExpressionAttributeValues: {
        ':permissions': permissions,
        ':now': new Date().toISOString()
      },
      ReturnValues: 'ALL_NEW'
    };

    const updateResult = await docClient.send(new UpdateCommand(updateParams));
    
    // Remove sensitive data from response
    const { password, encryptedData, refreshToken, ...safeStaff } = updateResult.Attributes;

    res.json({
      message: 'Staff permissions updated successfully',
      staff: safeStaff
    });

  } catch (error) {
    console.error('Update staff permissions error:', error);
    next(error);
  }
});

module.exports = router;