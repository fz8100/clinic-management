// PROPOSED IMPROVEMENT - staff.js with integrated image support
const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { addImageDataBatch, addImageData } = require('../utils/imageUtils');

const router = express.Router();

// Get all staff members with images
router.get('/', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    const user = req.user;
    const { search, sortBy = 'status', limit = '10', page = '1' } = req.query;
    
    // Query for staff members
    let filterExpression = 'role <> :patientRole';
    let expressionAttributeValues = { ':patientRole': 'patient' };
    
    if (user.role === 'clinic_admin' && user.clinicId) {
      filterExpression += ' AND clinicId = :clinicId';
      expressionAttributeValues[':clinicId'] = user.clinicId;
    }
    
    if (search) {
      filterExpression += ' AND (contains(firstName, :search) OR contains(lastName, :search) OR contains(email, :search))';
      expressionAttributeValues[':search'] = search;
    }
    
    const scanParams = {
      TableName: 'clinic_users',
      FilterExpression: filterExpression,
      ExpressionAttributeValues: expressionAttributeValues
    };
    
    const result = await docClient.send(new QueryCommand(scanParams));
    
    // Strip sensitive data
    let staff = result.Items.map(({ password, refreshToken, ...user }) => {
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
            encryptedData: undefined,
          };
        } catch (decryptError) {
          console.error('Error decrypting staff data:', decryptError);
          return { ...user, encryptedData: undefined };
        }
      }
      return user;
    });
    
    // 🚀 NEW: Add image data in batch (single operation for all images)
    staff = await addImageDataBatch(staff, 3600); // 1 hour expiration
    
    // Sort and paginate
    staff.sort((a, b) => {
      if (sortBy === 'status') {
        if (a.status === 'active' && b.status !== 'active') return -1;
        if (a.status !== 'active' && b.status === 'active') return 1;
        const aName = `${a.lastName} ${a.firstName}`.toLowerCase();
        const bName = `${b.lastName} ${b.firstName}`.toLowerCase();
        return aName.localeCompare(bName);
      }
      return 0;
    });
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    const totalItems = staff.length;
    const totalPages = Math.ceil(totalItems / limitNum);
    const paginatedStaff = staff.slice(startIndex, endIndex);
    
    res.json({ 
      staff: paginatedStaff,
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

// Get single staff member with image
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

    let staff = result.Item;
    
    // Authorization check
    if (user.role === 'clinic_admin' && user.clinicId !== staff.clinicId) {
      const error = new Error('Access denied - different clinic');
      error.statusCode = 403;
      return next(error);
    }

    // Strip sensitive data and decrypt
    const { password, refreshToken, ...staffData } = staff;
    
    if (staffData.encryptedData) {
      try {
        const sensitiveData = JSON.parse(
          require('../utils/encryption').decryptPHI(staffData.encryptedData)
        );
        staff = {
          ...staffData,
          phoneNumber: sensitiveData.phoneNumber || "",
          specialization: sensitiveData.specialization || "",
          department: sensitiveData.department || "",
          staffRole: sensitiveData.staffRole || "",
          bio: sensitiveData.bio || "",
          encryptedData: undefined,
        };
      } catch (decryptError) {
        console.error('Error decrypting staff data:', decryptError);
        staff = { ...staffData, encryptedData: undefined };
      }
    }

    // 🚀 NEW: Add image data
    staff = await addImageData(staff, 3600);

    res.json({ staff });
  } catch (error) {
    console.error('Get staff member error:', error);
    next(error);
  }
});

module.exports = router;