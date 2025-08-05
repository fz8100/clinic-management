const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize, authorizeRoleOrPermission } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

// Payment types
const PAYMENT_TYPES = [
  { value: 'cash', label: 'Cash' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'debit_card', label: 'Debit Card' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'check', label: 'Check' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'other', label: 'Other' }
];

// Tax rates for different countries (same as invoices)
const TAX_RATES = {
  'US': { rate: 0.08, name: 'Sales Tax' },
  'CA': { rate: 0.13, name: 'HST' },
  'MX': { rate: 0.16, name: 'IVA' },
  'UK': { rate: 0.20, name: 'VAT' },
  'AU': { rate: 0.10, name: 'GST' }
};

// Helper function to calculate tax
const calculateTax = (amount, country) => {
  const taxInfo = TAX_RATES[country] || TAX_RATES['US'];
  const taxAmount = amount * taxInfo.rate;
  return {
    taxRate: taxInfo.rate,
    taxName: taxInfo.name,
    taxAmount: parseFloat(taxAmount.toFixed(2)),
    totalWithTax: parseFloat((amount + taxAmount).toFixed(2))
  };
};

// Get payments for a patient (NEW - for patient details page)
router.get('/patient/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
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

    if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Get clinic payments and filter for this patient
    const params = {
      TableName: 'clinic_payments',
      IndexName: 'clinic-payments-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      FilterExpression: 'patientId = :patientId',
      ExpressionAttributeValues: {
        ':clinicId': patientResult.Item.clinicId,
        ':patientId': patientId
      },
      ScanIndexForward: false
    };

    const result = await docClient.send(new QueryCommand(params));
    const payments = result.Items || [];

    res.json({
      payments,
      count: payments.length
    });

  } catch (error) {
    console.error('Get patient payments error:', error);
    next(error);
  }
});

// Get payments with search, filtering, and sorting (ORIGINAL)
router.get('/', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['payments:read', 'payments:write', 'payments:complete']),
  query('search').optional().isString(),
  query('paymentType').optional().isString(),
  query('sortBy').optional().isIn(['createdAt', 'amount', 'patientName']),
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
      paymentType, 
      sortBy = 'createdAt', 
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
      TableName: 'clinic_payments',
      IndexName: 'clinic-payments-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': targetClinicId
      },
      Limit: parseInt(limit)
    };

    // Add filters
    const filterExpressions = [];
    if (search) {
      filterExpressions.push('(contains(patientName, :search) OR contains(paymentId, :search))');
      params.ExpressionAttributeValues[':search'] = search;
    }
    if (paymentType) {
      filterExpressions.push('paymentType = :paymentType');
      params.ExpressionAttributeValues[':paymentType'] = paymentType;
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
        (item.patientName && item.patientName.toLowerCase().includes(searchTerm)) ||
        (item.paymentId && item.paymentId.toLowerCase().includes(searchTerm)) ||
        (item.referenceNumber && item.referenceNumber.toLowerCase().includes(searchTerm))
      );
    }
    
    // Sort results
    items.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      
      if (sortBy === 'amount') {
        aVal = parseFloat(aVal) || 0;
        bVal = parseFloat(bVal) || 0;
      } else if (sortBy === 'patientName') {
        aVal = aVal?.toLowerCase() || '';
        bVal = bVal?.toLowerCase() || '';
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
      payments: paginatedItems,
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
    console.error('Get payments error:', error);
    next(error);
  }
});

// Get single payment (ORIGINAL)
router.get('/:paymentId', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['payments:read', 'payments:write', 'payments:complete'])
], async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    
    const params = {
      TableName: 'clinic_payments',
      Key: { paymentId }
    };

    const result = await docClient.send(new GetCommand(params));
    if (!result.Item) {
      const error = new Error('Payment not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== result.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    res.json({ payment: result.Item });
  } catch (error) {
    console.error('Get payment error:', error);
    next(error);
  }
});

// Create payment (ORIGINAL with TAXATION)
router.post('/', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['payments:read', 'payments:write', 'payments:complete']),
  body('patientId').isUUID(),
  body('patientName').isString().isLength({ min: 1, max: 100 }),
  body('amount').isFloat({ min: 0 }),
  body('paymentType').isIn(['cash', 'credit_card', 'debit_card', 'bank_transfer', 'check', 'insurance', 'other']),
  body('country').isString().isIn(['US', 'CA', 'MX', 'UK', 'AU']),
  body('invoiceId').optional().custom((value) => {
    // Allow undefined, null, empty string, or valid UUID
    if (value === undefined || value === null || value === '' || value === 'none') {
      return true;
    }
    // If a value is provided, it must be a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(value)) {
      throw new Error('invoiceId must be a valid UUID');
    }
    return true;
  }),
  body('description').optional().isString().isLength({ max: 500 }),
  body('referenceNumber').optional().isString().isLength({ max: 100 }),
  body('notes').optional().isString()
], async (req, res, next) => {
  try {
    // Validate input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    // Verify user has clinicId
    if (!req.user || !req.user.clinicId) {
      const error = new Error('User must be associated with a clinic to create payments');
      error.statusCode = 400;
      return next(error);
    }

    const {
      patientId,
      patientName,
      amount,
      paymentType,
      country,
      invoiceId,
      description,
      referenceNumber,
      notes
    } = req.body;

    // Validate patient exists and belongs to clinic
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

    if (patientResult.Item.clinicId !== req.user.clinicId) {
      const error = new Error('Patient does not belong to your clinic');
      error.statusCode = 403;
      return next(error);
    }

    // If invoiceId is provided and is a valid UUID, validate it exists and belongs to clinic
    if (invoiceId && invoiceId !== 'none' && invoiceId !== '' && invoiceId !== null) {
      const invoiceParams = {
        TableName: 'clinic_invoices',
        Key: { invoiceId }
      };

      const invoiceResult = await docClient.send(new GetCommand(invoiceParams));
      if (!invoiceResult.Item) {
        const error = new Error('Invoice not found');
      error.statusCode = 404;
      return next(error);
      }

      if (invoiceResult.Item.clinicId !== req.user.clinicId) {
        const error = new Error('Invoice does not belong to your clinic');
      error.statusCode = 403;
      return next(error);
      }
    }

    const paymentId = uuidv4();
    const now = new Date().toISOString();

    // Calculate tax
    const taxCalculation = calculateTax(parseFloat(amount), country);

    const payment = {
      paymentId,
      clinicId: req.user.clinicId,
      patientId,
      patientName,
      amount: parseFloat(amount),
      paymentType,
      country,
      taxRate: taxCalculation.taxRate,
      taxName: taxCalculation.taxName,
      taxAmount: taxCalculation.taxAmount,
      totalAmount: taxCalculation.totalWithTax,
      description: description || '',
      referenceNumber: referenceNumber || '',
      status: 'completed',
      paymentDate: now,
      notes: notes || '',
      createdAt: now,
      updatedAt: now,
      createdBy: req.user.userId,
      updatedBy: req.user.userId
    };

    // Only include invoiceId if it's provided, not 'none', and not empty
    if (invoiceId && invoiceId !== 'none' && invoiceId !== '' && invoiceId !== null) {
      payment.invoiceId = invoiceId;
    }

    const params = {
      TableName: 'clinic_payments',
      Item: payment,
      // Ensure payment ID is unique
      ConditionExpression: 'attribute_not_exists(paymentId)'
    };

    await docClient.send(new PutCommand(params));

    // Create audit log entry for HIPAA compliance
    const auditLog = {
      logId: uuidv4(),
      userId: req.user.userId,
      action: 'CREATE_PAYMENT',
      resourceType: 'payment',
      resourceId: paymentId,
      details: {
        patientId,
        amount: payment.amount,
        paymentType,
        totalAmount: payment.totalAmount
      },
      timestamp: now,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent') || '',
      clinicId: req.user.clinicId
    };

    const auditParams = {
      TableName: 'clinic_audit_logs',
      Item: auditLog
    };

    // Don't fail payment creation if audit log fails, but log the error
    try {
      await docClient.send(new PutCommand(auditParams));
    } catch (auditError) {
      console.error('Failed to create audit log:', auditError);
    }

    // Log successful payment creation
    console.log(`Payment created: ${paymentId} for patient ${patientId} by user ${req.user.userId}`);

    res.status(201).json({ message: 'Payment created successfully', payment });
  } catch (error) {
    // Handle DynamoDB conditional check failures
    if (error.code === 'ConditionalCheckFailedException') {
      const error = new Error('Payment ID already exists');
      error.statusCode = 409;
      return next(error);
    }

    console.error('Create payment error:', {
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
      userId: req.user?.userId,
      clinicId: req.user?.clinicId
    });

    res.status(500).json({ 
      error: 'Failed to create payment',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update payment (ORIGINAL with TAXATION)
router.put('/:paymentId', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['payments:read', 'payments:write', 'payments:complete']),
  body('patientName').optional().isString().isLength({ min: 1, max: 100 }),
  body('amount').optional().isFloat({ min: 0 }),
  body('paymentType').optional().isIn(['cash', 'credit_card', 'debit_card', 'bank_transfer', 'check', 'insurance', 'other']),
  body('country').optional().isString().isIn(['US', 'CA', 'MX', 'UK', 'AU']),
  body('description').optional().isString().isLength({ max: 500 }),
  body('referenceNumber').optional().isString().isLength({ max: 100 }),
  body('status').optional().isIn(['completed', 'pending', 'failed', 'refunded']),
  body('notes').optional().isString()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { paymentId } = req.params;
    
    // First get the existing item
    const getParams = {
      TableName: 'clinic_payments',
      Key: { paymentId }
    };

    const existingItem = await docClient.send(new GetCommand(getParams));
    if (!existingItem.Item) {
      const error = new Error('Payment not found');
      error.statusCode = 404;
      return next(error);
    }

    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== existingItem.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    const updates = { ...req.body };
    
    // Recalculate tax if amount or country changed
    if (updates.amount || updates.country) {
      const amount = updates.amount || existingItem.Item.amount;
      const country = updates.country || existingItem.Item.country;
      
      const taxCalculation = calculateTax(parseFloat(amount), country);
      
      updates.amount = parseFloat(amount);
      updates.taxRate = taxCalculation.taxRate;
      updates.taxName = taxCalculation.taxName;
      updates.taxAmount = taxCalculation.taxAmount;
      updates.totalAmount = taxCalculation.totalWithTax;
    }

    // Update only provided fields
    const updateExpressions = [];
    const expressionValues = {};
    const expressionNames = {};

    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        updateExpressions.push(`#${key} = :${key}`);
        expressionValues[`:${key}`] = updates[key];
        expressionNames[`#${key}`] = key;
      }
    });

    // Always update updatedAt and updatedBy
    updateExpressions.push('#updatedAt = :updatedAt', '#updatedBy = :updatedBy');
    expressionValues[':updatedAt'] = new Date().toISOString();
    expressionValues[':updatedBy'] = req.user.userId;
    expressionNames['#updatedAt'] = 'updatedAt';
    expressionNames['#updatedBy'] = 'updatedBy';

    const updateParams = {
      TableName: 'clinic_payments',
      Key: { paymentId },
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: expressionNames,
      ExpressionAttributeValues: expressionValues,
      ReturnValues: 'ALL_NEW'
    };

    const result = await docClient.send(new UpdateCommand(updateParams));
    res.json({ message: 'Payment updated successfully', payment: result.Attributes });
  } catch (error) {
    console.error('Update payment error:', error);
    next(error);
  }
});

// Delete payment (ORIGINAL)
router.delete('/:paymentId', [
  authenticate,
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['payments:read', 'payments:write', 'payments:complete'])
], async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    
    // First get the existing item for authorization
    const getParams = {
      TableName: 'clinic_payments',
      Key: { paymentId }
    };

    const existingItem = await docClient.send(new GetCommand(getParams));
    if (!existingItem.Item) {
      const error = new Error('Payment not found');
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
      TableName: 'clinic_payments',
      Key: { paymentId },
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
    res.json({ message: 'Payment deleted successfully' });
  } catch (error) {
    console.error('Delete payment error:', error);
    next(error);
  }
});

// Get payment types (ORIGINAL)
router.get('/types/list', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['payments:read', 'payments:write', 'payments:complete'])
], async (req, res, next) => {
  try {
    res.json({ paymentTypes: PAYMENT_TYPES });
  } catch (error) {
    console.error('Get payment types error:', error);
    next(error);
  }
});

// Get tax rates (ORIGINAL)
router.get('/tax/rates', [
  authenticate, 
  authorizeRoleOrPermission(['super_admin', 'clinic_admin'], ['payments:read', 'payments:write', 'payments:complete'])
], async (req, res, next) => {
  try {
    const countries = Object.keys(TAX_RATES).map(code => ({
      code,
      name: getCountryName(code),
      taxName: TAX_RATES[code].name,
      taxRate: TAX_RATES[code].rate
    }));
    
    res.json({ countries });
  } catch (error) {
    console.error('Get tax rates error:', error);
    next(error);
  }
});

// Helper function to get country names (ORIGINAL)
function getCountryName(code) {
  const names = {
    'US': 'United States',
    'CA': 'Canada',
    'MX': 'Mexico',
    'UK': 'United Kingdom',
    'AU': 'Australia'
  };
  return names[code] || code;
}

module.exports = router;