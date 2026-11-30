const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize, authorizeRoleOrPermission } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

// Get inventory items with search, pagination, and filtering
router.get('/', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['inventory:read']),
  query('search').optional().isString(),
  query('category').optional().isString(),
  query('sortBy').optional().isIn(['lowStock', 'createdAt', 'productName', 'quantity']),
  query('sortOrder').optional().isIn(['asc', 'desc']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('page').optional().isInt({ min: 1 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { 
      clinicId, 
      search, 
      category, 
      sortBy = 'lowStock', 
      sortOrder = 'desc', 
      limit = 10, 
      page = 1 
    } = req.query;
    const targetClinicId = clinicId || req.user.clinicId;
    
    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== targetClinicId) {
      const error = new Error('Access denied to this clinic');
      error.statusCode = 403;
      return next(error);
    }

    const params = {
      TableName: 'clinic_inventory',
      IndexName: 'clinic-inventory-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': targetClinicId
      }
    };

    // Add filters
    const filterExpressions = [];
    if (search) {
      filterExpressions.push('(contains(productName, :search) OR contains(description, :search))');
      params.ExpressionAttributeValues[':search'] = search;
    }
    if (category) {
      filterExpressions.push('category = :category');
      params.ExpressionAttributeValues[':category'] = category;
    }

    if (filterExpressions.length > 0) {
      params.FilterExpression = filterExpressions.join(' AND ');
    }

    const result = await docClient.send(new QueryCommand(params));
    let items = result.Items || [];

    // Apply search filter if provided
    if (search && search.trim()) {
      const searchTerm = search.toLowerCase().trim();
      items = items.filter(item => 
        (item.productName && item.productName.toLowerCase().includes(searchTerm)) ||
        (item.description && item.description.toLowerCase().includes(searchTerm)) ||
        (item.supplier && item.supplier.toLowerCase().includes(searchTerm))
      );
    }

    // Sort items - low stock first, then by other criteria
    items.sort((a, b) => {
      if (sortBy === 'lowStock') {
        // Calculate if items are low stock
        const aLowStock = a.quantity <= (a.minimumStock || 0);
        const bLowStock = b.quantity <= (b.minimumStock || 0);
        
        // Low stock items first
        if (aLowStock && !bLowStock) return -1;
        if (!aLowStock && bLowStock) return 1;
        
        // If both are low stock or both are not, sort by quantity (ascending - lowest first)
        return a.quantity - b.quantity;
      }

      // Other sorting options
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      
      if (sortBy === 'productName') {
        aVal = aVal?.toLowerCase() || '';
        bVal = bVal?.toLowerCase() || '';
      } else if (sortBy === 'quantity') {
        aVal = parseFloat(aVal) || 0;
        bVal = parseFloat(bVal) || 0;
      }
      
      if (sortOrder === 'desc') {
        return bVal > aVal ? 1 : -1;
      }
      return aVal > bVal ? 1 : -1;
    });

    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    const totalItems = items.length;
    const totalPages = Math.ceil(totalItems / limitNum);
    const paginatedItems = items.slice(startIndex, endIndex);

    res.json({ 
      inventory: paginatedItems,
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
    console.error('Get inventory error:', error);
    next(error);
  }
});

// Get single inventory item
router.get('/:productId', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['inventory:read', 'inventory:write'])
], async (req, res, next) => {
  try {
    const { productId } = req.params;
    
    const params = {
      TableName: 'clinic_inventory',
      Key: { productId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Product not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== result.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    res.json({ product: result.Item });
  } catch (error) {
    console.error('Get inventory item error:', error);
    next(error);
  }
});

// Create inventory item
router.post('/', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['inventory:write']),
  body('productName').isString().isLength({ min: 1, max: 100 }),
  body('category').isString(), // Category validation will be done dynamically in the handler
  body('description').optional().isString().isLength({ max: 500 }),
  body('quantity').isInt({ min: 0 }),
  body('unitPrice').isFloat({ min: 0 }),
  body('supplier').optional().isString().isLength({ max: 100 }),
  body('expiryDate').optional().isISO8601(),
  body('minimumStock').optional().isInt({ min: 0 }),
  body('imageUrl').optional().isURL()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const {
      productName,
      category,
      description,
      quantity,
      unitPrice,
      supplier,
      expiryDate,
      minimumStock,
      imageUrl
    } = req.body;

    // Validate category against clinic's configured categories
    const clinicId = req.user.clinicId;
    const configParams = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const configResult = await docClient.send(new GetCommand(configParams));
    
    if (configResult.Item && configResult.Item.clinicOfferings) {
      const offerings = configResult.Item.clinicOfferings;
      
      // Get all enabled category IDs (default + custom)
      const enabledDefaultCategoryIds = offerings.inventoryCategories.enabledCategories
        .filter(cat => cat.enabled)
        .map(cat => cat.id);

      const enabledCustomCategoryIds = offerings.inventoryCategories.customCategories
        .filter(cat => cat.enabled)
        .map(cat => cat.id);

      const allEnabledCategoryIds = [...enabledDefaultCategoryIds, ...enabledCustomCategoryIds];

      if (!allEnabledCategoryIds.includes(category)) {
        const error = new Error('Invalid category. Category must be one of the enabled categories for this clinic.');
        error.statusCode = 400;
        return next(error);
      }
    } else {
      // Fallback validation for clinics without configuration
      const defaultCategories = ['medical_devices', 'medications', 'supplies', 'equipment', 'consumables', 'other'];
      if (!defaultCategories.includes(category)) {
        const error = new Error('Invalid category. Please use one of the default categories.');
        error.statusCode = 400;
        return next(error);
      }
    }

    const productId = uuidv4();
    const now = new Date().toISOString();

    const product = {
      productId,
      clinicId: req.user.clinicId,
      productName,
      category,
      description: description || '',
      quantity: parseInt(quantity),
      unitPrice: parseFloat(unitPrice),
      supplier: supplier || '',
      expiryDate: expiryDate || null,
      minimumStock: minimumStock ? parseInt(minimumStock) : 0,
      imageUrl: imageUrl || null,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      createdBy: req.user.userId,
      updatedBy: req.user.userId
    };

    const params = {
      TableName: 'clinic_inventory',
      Item: product
    };

    await docClient.send(new PutCommand(params));
    res.status(201).json({ message: 'Product created successfully', product });
  } catch (error) {
    console.error('Create inventory error:', error);
    next(error);
  }
});

// Update inventory item
router.put('/:productId', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['inventory:write']),
  body('productName').optional().isString().isLength({ min: 1, max: 100 }),
  body('category').optional().isString(), // Category validation will be done dynamically in the handler
  body('description').optional().isString().isLength({ max: 500 }),
  body('quantity').optional().isInt({ min: 0 }),
  body('unitPrice').optional().isFloat({ min: 0 }),
  body('supplier').optional().isString().isLength({ max: 100 }),
  body('expiryDate').optional().isISO8601(),
  body('minimumStock').optional().isInt({ min: 0 }),
  body('imageUrl').optional().isURL(),
  body('status').optional().isIn(['active', 'inactive', 'discontinued'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { productId } = req.params;
    
    // First get the existing item
    const getParams = {
      TableName: 'clinic_inventory',
      Key: { productId }
    };

    const existingItem = await docClient.send(new GetCommand(getParams));
    if (!existingItem.Item) {
      const error = new Error('Product not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== existingItem.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Validate category if being updated
    if (req.body.category) {
      const clinicId = req.user.clinicId;
      const configParams = {
        TableName: 'clinic_configuration',
        Key: { clinicId }
      };

      const configResult = await docClient.send(new GetCommand(configParams));
      
      if (configResult.Item && configResult.Item.clinicOfferings) {
        const offerings = configResult.Item.clinicOfferings;
        
        // Get all enabled category IDs (default + custom)
        const enabledDefaultCategoryIds = offerings.inventoryCategories.enabledCategories
          .filter(cat => cat.enabled)
          .map(cat => cat.id);

        const enabledCustomCategoryIds = offerings.inventoryCategories.customCategories
          .filter(cat => cat.enabled)
          .map(cat => cat.id);

        const allEnabledCategoryIds = [...enabledDefaultCategoryIds, ...enabledCustomCategoryIds];

        if (!allEnabledCategoryIds.includes(req.body.category)) {
          const error = new Error('Invalid category. Category must be one of the enabled categories for this clinic.');
          error.statusCode = 400;
          return next(error);
        }
      } else {
        // Fallback validation for clinics without configuration
        const defaultCategories = ['medical_devices', 'medications', 'supplies', 'equipment', 'consumables', 'other'];
        if (!defaultCategories.includes(req.body.category)) {
          const error = new Error('Invalid category. Please use one of the default categories.');
          error.statusCode = 400;
          return next(error);
        }
      }
    }

    // Update only provided fields
    const updateFields = {};
    const updateExpressions = [];
    const expressionValues = {};

    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        updateExpressions.push(`#${key} = :${key}`);
        expressionValues[`:${key}`] = req.body[key];
        updateFields[key] = req.body[key];
      }
    });

    // Always update updatedAt and updatedBy
    updateExpressions.push('#updatedAt = :updatedAt', '#updatedBy = :updatedBy');
    expressionValues[':updatedAt'] = new Date().toISOString();
    expressionValues[':updatedBy'] = req.user.userId;

    const updateParams = {
      TableName: 'clinic_inventory',
      Key: { productId },
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: Object.fromEntries(
        [...Object.keys(updateFields), 'updatedAt', 'updatedBy'].map(key => [`#${key}`, key])
      ),
      ExpressionAttributeValues: expressionValues,
      ReturnValues: 'ALL_NEW'
    };

    const result = await docClient.send(new UpdateCommand(updateParams));
    res.json({ message: 'Product updated successfully', product: result.Attributes });
  } catch (error) {
    console.error('Update inventory error:', error);
    next(error);
  }
});

// Delete inventory item
router.delete('/:productId', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['inventory:write'])
], async (req, res, next) => {
  try {
    const { productId } = req.params;
    
    // First get the existing item for authorization
    const getParams = {
      TableName: 'clinic_inventory',
      Key: { productId }
    };

    const existingItem = await docClient.send(new GetCommand(getParams));
    if (!existingItem.Item) {
      const error = new Error('Product not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== existingItem.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Soft delete by updating status
    const updateParams = {
      TableName: 'clinic_inventory',
      Key: { productId },
      UpdateExpression: 'SET #status = :status, #updatedAt = :updatedAt, #updatedBy = :updatedBy',
      ExpressionAttributeNames: {
        '#status': 'status',
        '#updatedAt': 'updatedAt',
        '#updatedBy': 'updatedBy'
      },
      ExpressionAttributeValues: {
        ':status': 'deleted',
        ':updatedAt': new Date().toISOString(),
        ':updatedBy': req.user.userId
      }
    };

    await docClient.send(new UpdateCommand(updateParams));
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete inventory error:', error);
    next(error);
  }
});

// Get inventory categories (now uses configured categories)
router.get('/categories/list', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['inventory:read', 'inventory:write'])
], async (req, res, next) => {
  try {
    const clinicId = req.user.clinicId;

    // Get clinic configuration to get enabled categories
    const params = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item || !result.Item.clinicOfferings) {
      // Fallback to default categories if no configuration exists
      const categories = [
        { value: 'medical_devices', label: 'Medical Devices' },
        { value: 'medications', label: 'Medications' },
        { value: 'supplies', label: 'Medical Supplies' },
        { value: 'equipment', label: 'Equipment' },
        { value: 'consumables', label: 'Consumables' },
        { value: 'other', label: 'Other' }
      ];
      return res.json({ categories });
    }

    const offerings = result.Item.clinicOfferings;
    
    // Get all enabled categories (default + custom)
    const enabledDefaultCategories = offerings.inventoryCategories.enabledCategories
      .filter(cat => cat.enabled)
      .map(cat => ({ value: cat.id, label: cat.name }));

    const enabledCustomCategories = offerings.inventoryCategories.customCategories
      .filter(cat => cat.enabled)
      .map(cat => ({ value: cat.id, label: cat.name }));

    const allEnabledCategories = [...enabledDefaultCategories, ...enabledCustomCategories];

    res.json({ categories: allEnabledCategories });
  } catch (error) {
    console.error('Get categories error:', error);
    next(error);
  }
});

module.exports = router;