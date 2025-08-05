const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize, authorizeRoleOrPermission } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

// Get expenses with search, pagination, and filtering
router.get('/', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['expenses:read', 'expenses:write']),
  query('search').optional().isString(),
  query('category').optional().isString(),
  query('vendor').optional().isString(),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('page').optional().isInt({ min: 1 }),
  query('sortBy').optional().isIn(['date', 'totalAmount', 'vendor', 'category']),
  query('sortOrder').optional().isIn(['asc', 'desc'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { clinicId, search, category, vendor, limit = 10, page = 1, sortBy = 'date', sortOrder = 'desc' } = req.query;
    const targetClinicId = clinicId || req.user.clinicId;
    
    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== targetClinicId) {
      const error = new Error('Access denied to this clinic');
      error.statusCode = 403;
      return next(error);
    }

    const params = {
      TableName: 'clinic_expenses',
      IndexName: 'clinic-expenses-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': targetClinicId
      }
    };

    // Add filters
    const filterExpressions = [];
    if (search) {
      filterExpressions.push('(contains(vendor, :search) OR contains(notes, :search) OR contains(category, :search))');
      params.ExpressionAttributeValues[':search'] = search;
    }
    if (category && category !== 'all') {
      filterExpressions.push('category = :category');
      params.ExpressionAttributeValues[':category'] = category;
    }
    if (vendor) {
      filterExpressions.push('vendor = :vendor');
      params.ExpressionAttributeValues[':vendor'] = vendor;
    }

    if (filterExpressions.length > 0) {
      params.FilterExpression = filterExpressions.join(' AND ');
    }

    const result = await docClient.send(new QueryCommand(params));
    
    // Sort items
    let sortedItems = [...result.Items];
    sortedItems.sort((a, b) => {
      let aValue = a[sortBy] || '';
      let bValue = b[sortBy] || '';
      
      if (sortBy === 'totalAmount') {
        aValue = parseFloat(aValue) || 0;
        bValue = parseFloat(bValue) || 0;
      } else if (sortBy === 'date') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }
      
      if (sortOrder === 'desc') {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      } else {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      }
    });
    
    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    const totalItems = sortedItems.length;
    const totalPages = Math.ceil(totalItems / limitNum);
    const paginatedItems = sortedItems.slice(startIndex, endIndex);
    
    res.json({ 
      expenses: paginatedItems,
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
    console.error('Get expenses error:', error);
    next(error);
  }
});

// Get single expense
router.get('/:expenseId', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['expenses:read', 'expenses:write'])
], async (req, res, next) => {
  try {
    const { expenseId } = req.params;
    
    const params = {
      TableName: 'clinic_expenses',
      Key: { expenseId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Expense not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== result.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    res.json({ expense: result.Item });
  } catch (error) {
    console.error('Get expense error:', error);
    next(error);
  }
});

// Create expense
router.post('/', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['expenses:write']),
  body('date').isISO8601(),
  body('vendor').isString().isLength({ min: 1, max: 100 }),
  body('category').isString().isIn(['office_supplies', 'medical_supplies', 'equipment', 'utilities', 'rent', 'insurance', 'marketing', 'maintenance', 'software', 'training', 'travel', 'meals', 'other']),
  body('totalAmount').isFloat({ min: 0 }),
  body('taxPercentage').optional().isFloat({ min: 0, max: 100 }),
  body('notes').optional().isString().isLength({ max: 500 }),
  body('expenseType').isString().isIn(['general', 'product']),
  body('productId').optional().isString(),
  body('unitCost').optional().isFloat({ min: 0 }),
  body('quantity').optional().isInt({ min: 1 })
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
      date,
      vendor,
      category,
      totalAmount,
      taxPercentage,
      notes,
      expenseType,
      productId,
      unitCost,
      quantity
    } = req.body;

    // If product is selected, validate required fields
    if (expenseType === 'product') {
      if (!productId || !unitCost || !quantity) {
        const error = new Error('Product ID, unit cost, and quantity are required for product expenses');
        error.statusCode = 400;
        return next(error);
      }

      // Check if product exists and user has access
      const productParams = {
        TableName: 'clinic_inventory',
        Key: { productId }
      };

      const productResult = await docClient.send(new GetCommand(productParams));
      if (!productResult.Item) {
        const error = new Error('Product not found');
        error.statusCode = 404;
        return next(error);
      }

      if (req.user.role !== 'super_admin' && req.user.clinicId !== productResult.Item.clinicId) {
        const error = new Error('Access denied to this product');
        error.statusCode = 403;
        return next(error);
      }

      // Update product stock quantity
      const updateParams = {
        TableName: 'clinic_inventory',
        Key: { productId },
        UpdateExpression: 'SET quantity = quantity + :quantity, #updatedAt = :updatedAt, #updatedBy = :updatedBy',
        ExpressionAttributeNames: {
          '#updatedAt': 'updatedAt',
          '#updatedBy': 'updatedBy'
        },
        ExpressionAttributeValues: {
          ':quantity': parseInt(quantity),
          ':updatedAt': new Date().toISOString(),
          ':updatedBy': req.user.userId
        }
      };

      await docClient.send(new UpdateCommand(updateParams));
    }

    const expenseId = uuidv4();
    const now = new Date().toISOString();

    const expense = {
      expenseId,
      clinicId: req.user.clinicId,
      date,
      vendor,
      category,
      totalAmount: parseFloat(totalAmount),
      taxPercentage: taxPercentage ? parseFloat(taxPercentage) : 0,
      notes: notes || '',
      expenseType,
      productId: productId || null,
      unitCost: unitCost ? parseFloat(unitCost) : null,
      quantity: quantity ? parseInt(quantity) : null,
      createdAt: now,
      updatedAt: now,
      createdBy: req.user.userId,
      updatedBy: req.user.userId
    };

    const params = {
      TableName: 'clinic_expenses',
      Item: expense
    };

    await docClient.send(new PutCommand(params));
    res.status(201).json({ message: 'Expense created successfully', expense });
  } catch (error) {
    console.error('Create expense error:', error);
    next(error);
  }
});

// Update expense
router.put('/:expenseId', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['expenses:write']),
  body('date').optional().isISO8601(),
  body('vendor').optional().isString().isLength({ min: 1, max: 100 }),
  body('category').optional().isString().isIn(['office_supplies', 'medical_supplies', 'equipment', 'utilities', 'rent', 'insurance', 'marketing', 'maintenance', 'software', 'training', 'travel', 'meals', 'other']),
  body('totalAmount').optional().isFloat({ min: 0 }),
  body('taxPercentage').optional().isFloat({ min: 0, max: 100 }),
  body('notes').optional().isString().isLength({ max: 500 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { expenseId } = req.params;
    
    // First get the existing item
    const getParams = {
      TableName: 'clinic_expenses',
      Key: { expenseId }
    };

    const existingItem = await docClient.send(new GetCommand(getParams));
    if (!existingItem.Item) {
      const error = new Error('Expense not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== existingItem.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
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
      TableName: 'clinic_expenses',
      Key: { expenseId },
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: Object.fromEntries(
        [...Object.keys(updateFields), 'updatedAt', 'updatedBy'].map(key => [`#${key}`, key])
      ),
      ExpressionAttributeValues: expressionValues,
      ReturnValues: 'ALL_NEW'
    };

    const result = await docClient.send(new UpdateCommand(updateParams));
    res.json({ message: 'Expense updated successfully', expense: result.Attributes });
  } catch (error) {
    console.error('Update expense error:', error);
    next(error);
  }
});

// Delete expense
router.delete('/:expenseId', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['expenses:write'])
], async (req, res, next) => {
  try {
    const { expenseId } = req.params;
    
    // First get the existing item for authorization
    const getParams = {
      TableName: 'clinic_expenses',
      Key: { expenseId }
    };

    const existingItem = await docClient.send(new GetCommand(getParams));
    if (!existingItem.Item) {
      const error = new Error('Expense not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== existingItem.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // If this was a product expense, we need to adjust the inventory back
    if (existingItem.Item.expenseType === 'product' && existingItem.Item.productId && existingItem.Item.quantity) {
      const updateParams = {
        TableName: 'clinic_inventory',
        Key: { productId: existingItem.Item.productId },
        UpdateExpression: 'SET quantity = quantity - :quantity, #updatedAt = :updatedAt, #updatedBy = :updatedBy',
        ExpressionAttributeNames: {
          '#updatedAt': 'updatedAt',
          '#updatedBy': 'updatedBy'
        },
        ExpressionAttributeValues: {
          ':quantity': existingItem.Item.quantity,
          ':updatedAt': new Date().toISOString(),
          ':updatedBy': req.user.userId
        },
        ConditionExpression: 'quantity >= :quantity'
      };

      try {
        await docClient.send(new UpdateCommand(updateParams));
      } catch (error) {
        if (error.name === 'ConditionalCheckFailedException') {
          const warning = new Error('Cannot delete expense: insufficient stock quantity to reverse');
          warning.statusCode = 409;
          return next(warning);
        }
        throw error;
      }
    }

    // Delete the expense
    const deleteParams = {
      TableName: 'clinic_expenses',
      Key: { expenseId }
    };

    await docClient.send(new DeleteCommand(deleteParams));
    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Delete expense error:', error);
    next(error);
  }
});

// Get expense categories
router.get('/categories/list', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['expenses:read', 'expenses:write'])
], async (req, res, next) => {
  try {
    const categories = [
      { value: 'office_supplies', label: 'Office Supplies' },
      { value: 'medical_supplies', label: 'Medical Supplies' },
      { value: 'equipment', label: 'Equipment' },
      { value: 'utilities', label: 'Utilities' },
      { value: 'rent', label: 'Rent' },
      { value: 'insurance', label: 'Insurance' },
      { value: 'marketing', label: 'Marketing' },
      { value: 'maintenance', label: 'Maintenance' },
      { value: 'software', label: 'Software' },
      { value: 'training', label: 'Training' },
      { value: 'travel', label: 'Travel' },
      { value: 'meals', label: 'Meals' },
      { value: 'other', label: 'Other' }
    ];
    
    res.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    next(error);
  }
});

// Get tax rates
router.get('/tax-rates/list', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['expenses:read', 'expenses:write'])
], async (req, res, next) => {
  try {
    const taxRates = [
      { value: 0, label: '0%' },
      { value: 5, label: '5%' },
      { value: 8, label: '8%' },
      { value: 10, label: '10%' },
      { value: 12, label: '12%' },
      { value: 15, label: '15%' },
      { value: 18, label: '18%' },
      { value: 20, label: '20%' },
      { value: 25, label: '25%' }
    ];
    
    res.json({ taxRates });
  } catch (error) {
    console.error('Get tax rates error:', error);
    next(error);
  }
});

module.exports = router;