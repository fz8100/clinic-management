const { QueryCommand, PutCommand, GetCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Default configuration structure
const getDefaultConfiguration = (clinicId) => ({
  clinicId,
  businessDetails: {
    businessName: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'US'
    },
    contact: {
      phone: '',
      email: '',
      website: ''
    },
    taxInfo: {
      taxId: '',
      businessType: ''
    },
    branding: {
      logo: '',
      colors: {
        primary: '#3b82f6',
        secondary: '#64748b'
      }
    }
  },
  operatingHours: {
    timezone: 'America/New_York',
    hours: {
      monday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
      tuesday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
      wednesday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
      thursday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
      friday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
      saturday: { enabled: false, openTime: '09:00', closeTime: '17:00' },
      sunday: { enabled: false, openTime: '09:00', closeTime: '17:00' }
    }
  },
  clinicOfferings: {
    inventoryCategories: {
      enabledCategories: [
        { id: 'medical_devices', name: 'Medical Devices', enabled: true, taxPercentage: 8.0, isDefault: true },
        { id: 'medications', name: 'Medications', enabled: true, taxPercentage: 0.0, isDefault: true },
        { id: 'supplies', name: 'Medical Supplies', enabled: true, taxPercentage: 8.0, isDefault: true },
        { id: 'equipment', name: 'Equipment', enabled: true, taxPercentage: 8.0, isDefault: true },
        { id: 'consumables', name: 'Consumables', enabled: true, taxPercentage: 8.0, isDefault: true },
        { id: 'other', name: 'Other', enabled: true, taxPercentage: 8.0, isDefault: true }
      ],
      customCategories: []
    },
    consultationTypes: {
      enabledTypes: [
        { id: 'consultation', name: 'Consultation', enabled: true, taxPercentage: 8.0, isDefault: true },
        { id: 'checkup', name: 'Checkup', enabled: true, taxPercentage: 8.0, isDefault: true },
        { id: 'procedure', name: 'Procedure', enabled: true, taxPercentage: 8.0, isDefault: true },
        { id: 'follow_up', name: 'Follow-up', enabled: true, taxPercentage: 8.0, isDefault: true }
      ],
      customTypes: []
    }
  },
  preferences: {
    // Future extensible preferences
    taxPreferences: {
      defaultTaxRate: 0.08,
      taxCalculationMethod: 'inclusive'
    },
    inventoryCategories: [],
    notificationSettings: {
      emailNotifications: true,
      smsNotifications: false,
      appointmentReminders: true
    }
  }
});

// Get complete clinic configuration
router.get('/', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const clinicId = req.user.clinicId;

    const params = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      // Return default configuration if not found
      return res.json({
        configuration: getDefaultConfiguration(clinicId)
      });
    }

    res.json({ configuration: result.Item });
  } catch (error) {
    console.error('Get clinic configuration error:', error);
    next(error);
  }
});

// Update complete clinic configuration
router.post('/', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('businessDetails.businessName').optional().trim().isLength({ min: 1, max: 100 }),
  body('businessDetails.address.street').optional().trim().isLength({ max: 200 }),
  body('businessDetails.address.city').optional().trim().isLength({ max: 100 }),
  body('businessDetails.address.state').optional().trim().isLength({ max: 100 }),
  body('businessDetails.address.zipCode').optional().trim().isLength({ max: 20 }),
  body('businessDetails.address.country').optional().isIn(['US', 'CA', 'MX', 'UK', 'AU']),
  body('businessDetails.contact.phone').optional().trim().isLength({ max: 20 }),
  body('businessDetails.contact.email').optional({ values: 'falsy' }).isEmail().normalizeEmail(),
  body('businessDetails.contact.website').optional({ values: 'falsy' }).isURL(),
  body('businessDetails.taxInfo.taxId').optional().trim().isLength({ max: 50 }),
  body('businessDetails.taxInfo.businessType').optional().trim().isLength({ max: 100 }),
  body('businessDetails.branding.logo').optional({ values: 'falsy' }).isURL(),
  body('businessDetails.branding.colors.primary').optional({ values: 'falsy' }).isHexColor(),
  body('businessDetails.branding.colors.secondary').optional({ values: 'falsy' }).isHexColor(),
  body('operatingHours.timezone').optional().isString(),
  body('operatingHours.hours.*.enabled').optional().isBoolean(),
  body('operatingHours.hours.*.openTime').optional().matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  body('operatingHours.hours.*.closeTime').optional().matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const clinicId = req.user.clinicId;
    const now = new Date().toISOString();

    // Get existing configuration
    const existingParams = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const existing = await docClient.send(new GetCommand(existingParams));
    const baseConfig = existing.Item || getDefaultConfiguration(clinicId);

    // Merge with new data
    const updatedConfig = {
      ...baseConfig,
      ...req.body,
      clinicId,
      updatedAt: now,
      updatedBy: req.user.userId
    };

    // Preserve createdAt if it exists
    if (existing.Item && existing.Item.createdAt) {
      updatedConfig.createdAt = existing.Item.createdAt;
    } else {
      updatedConfig.createdAt = now;
    }

    // Validate operating hours if provided
    if (req.body.operatingHours && req.body.operatingHours.hours) {
      const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      
      for (const day of days) {
        if (updatedConfig.operatingHours.hours[day] && updatedConfig.operatingHours.hours[day].enabled) {
          const openTime = updatedConfig.operatingHours.hours[day].openTime;
          const closeTime = updatedConfig.operatingHours.hours[day].closeTime;
          
          const openMinutes = parseInt(openTime.split(':')[0]) * 60 + parseInt(openTime.split(':')[1]);
          const closeMinutes = parseInt(closeTime.split(':')[0]) * 60 + parseInt(closeTime.split(':')[1]);
          
          if (openMinutes >= closeMinutes) {
            const error = new Error(`Invalid operating hours for ${day}: open time must be before close time`);
            error.statusCode = 400;
            return next(error);
          }
        }
      }
    }

    const params = {
      TableName: 'clinic_configuration',
      Item: updatedConfig
    };

    await docClient.send(new PutCommand(params));

    res.json({ 
      message: 'Clinic configuration saved successfully', 
      configuration: updatedConfig 
    });
  } catch (error) {
    console.error('Save clinic configuration error:', error);
    next(error);
  }
});

// Update business details only
router.patch('/business-details', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('businessName').optional().trim().isLength({ min: 1, max: 100 }),
  body('address.street').optional().trim().isLength({ max: 200 }),
  body('address.city').optional().trim().isLength({ max: 100 }),
  body('address.state').optional().trim().isLength({ max: 100 }),
  body('address.zipCode').optional().trim().isLength({ max: 20 }),
  body('address.country').optional().isIn(['US', 'CA', 'MX', 'UK', 'AU']),
  body('contact.phone').optional().trim().isLength({ max: 20 }),
  body('contact.email').optional({ values: 'falsy' }).isEmail().normalizeEmail(),
  body('contact.website').optional({ values: 'falsy' }).isURL(),
  body('taxInfo.taxId').optional().trim().isLength({ max: 50 }),
  body('taxInfo.businessType').optional().trim().isLength({ max: 100 }),
  body('branding.logo').optional({ values: 'falsy' }).isURL(),
  body('branding.colors.primary').optional({ values: 'falsy' }).isHexColor(),
  body('branding.colors.secondary').optional({ values: 'falsy' }).isHexColor()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Business details validation errors:', JSON.stringify({
        endpoint: '/business-details',
        errors: errors.array(),
        requestBody: req.body
      }, null, 2));
      
      const error = new Error('Business details validation failed');
      error.statusCode = 400;
      error.details = errors.array().map(err => ({
        field: err.path || err.param,
        message: err.msg,
        value: err.value,
        location: err.location
      }));
      return next(error);
    }

    const clinicId = req.user.clinicId;
    const now = new Date().toISOString();

    // Get existing configuration
    const existingParams = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const existing = await docClient.send(new GetCommand(existingParams));
    const baseConfig = existing.Item || getDefaultConfiguration(clinicId);

    // Update only business details
    const updatedConfig = {
      ...baseConfig,
      businessDetails: {
        ...baseConfig.businessDetails,
        ...req.body
      },
      updatedAt: now,
      updatedBy: req.user.userId
    };

    if (!existing.Item) {
      updatedConfig.createdAt = now;
    }

    const params = {
      TableName: 'clinic_configuration',
      Item: updatedConfig
    };

    await docClient.send(new PutCommand(params));

    res.json({ 
      message: 'Business details updated successfully', 
      configuration: updatedConfig 
    });
  } catch (error) {
    console.error('Update business details error:', error);
    next(error);
  }
});

// Update operating hours only
router.patch('/operating-hours', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  // Conditional validation: only validate time format when day is enabled
  body('hours.monday.enabled').optional().isBoolean(),
  body('hours.monday.openTime').custom((value, { req }) => {
    if (req.body.hours?.monday?.enabled === false) return true; // Skip validation for closed days
    if (!value) throw new Error('Open time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.monday.closeTime').custom((value, { req }) => {
    if (req.body.hours?.monday?.enabled === false) return true; // Skip validation for closed days
    if (!value) throw new Error('Close time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.tuesday.enabled').optional().isBoolean(),
  body('hours.tuesday.openTime').custom((value, { req }) => {
    if (req.body.hours?.tuesday?.enabled === false) return true;
    if (!value) throw new Error('Open time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.tuesday.closeTime').custom((value, { req }) => {
    if (req.body.hours?.tuesday?.enabled === false) return true;
    if (!value) throw new Error('Close time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.wednesday.enabled').optional().isBoolean(),
  body('hours.wednesday.openTime').custom((value, { req }) => {
    if (req.body.hours?.wednesday?.enabled === false) return true;
    if (!value) throw new Error('Open time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.wednesday.closeTime').custom((value, { req }) => {
    if (req.body.hours?.wednesday?.enabled === false) return true;
    if (!value) throw new Error('Close time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.thursday.enabled').optional().isBoolean(),
  body('hours.thursday.openTime').custom((value, { req }) => {
    if (req.body.hours?.thursday?.enabled === false) return true;
    if (!value) throw new Error('Open time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.thursday.closeTime').custom((value, { req }) => {
    if (req.body.hours?.thursday?.enabled === false) return true;
    if (!value) throw new Error('Close time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.friday.enabled').optional().isBoolean(),
  body('hours.friday.openTime').custom((value, { req }) => {
    if (req.body.hours?.friday?.enabled === false) return true;
    if (!value) throw new Error('Open time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.friday.closeTime').custom((value, { req }) => {
    if (req.body.hours?.friday?.enabled === false) return true;
    if (!value) throw new Error('Close time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.saturday.enabled').optional().isBoolean(),
  body('hours.saturday.openTime').custom((value, { req }) => {
    if (req.body.hours?.saturday?.enabled === false) return true;
    if (!value) throw new Error('Open time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.saturday.closeTime').custom((value, { req }) => {
    if (req.body.hours?.saturday?.enabled === false) return true;
    if (!value) throw new Error('Close time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.sunday.enabled').optional().isBoolean(),
  body('hours.sunday.openTime').custom((value, { req }) => {
    if (req.body.hours?.sunday?.enabled === false) return true;
    if (!value) throw new Error('Open time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('hours.sunday.closeTime').custom((value, { req }) => {
    if (req.body.hours?.sunday?.enabled === false) return true;
    if (!value) throw new Error('Close time is required when day is enabled');
    if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) throw new Error('Invalid time format (HH:mm)');
    return true;
  }),
  body('timezone').optional().isString()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const clinicId = req.user.clinicId;
    const now = new Date().toISOString();

    // Validate operating hours
    if (req.body.hours) {
      const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      
      // Check if at least one day is enabled
      const enabledDays = days.filter(day => req.body.hours[day] && req.body.hours[day].enabled);
      if (enabledDays.length === 0) {
        const error = new Error('At least one day must be enabled for operating hours');
        error.statusCode = 400;
        return next(error);
      }
      
      for (const day of days) {
        if (req.body.hours[day] && req.body.hours[day].enabled) {
          const openTime = req.body.hours[day].openTime;
          const closeTime = req.body.hours[day].closeTime;
          
          if (openTime && closeTime) {
            const openMinutes = parseInt(openTime.split(':')[0]) * 60 + parseInt(openTime.split(':')[1]);
            const closeMinutes = parseInt(closeTime.split(':')[0]) * 60 + parseInt(closeTime.split(':')[1]);
            
            if (openMinutes >= closeMinutes) {
              const error = new Error(`Invalid operating hours for ${day}: open time must be before close time`);
              error.statusCode = 400;
              return next(error);
            }
          }
        }
      }
    }

    // Get existing configuration
    const existingParams = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const existing = await docClient.send(new GetCommand(existingParams));
    const baseConfig = existing.Item || getDefaultConfiguration(clinicId);

    // Update only operating hours
    const updatedConfig = {
      ...baseConfig,
      operatingHours: {
        ...baseConfig.operatingHours,
        ...req.body
      },
      updatedAt: now,
      updatedBy: req.user.userId
    };

    if (!existing.Item) {
      updatedConfig.createdAt = now;
    }

    const params = {
      TableName: 'clinic_configuration',
      Item: updatedConfig
    };

    await docClient.send(new PutCommand(params));

    res.json({ 
      message: 'Operating hours updated successfully', 
      configuration: updatedConfig 
    });
  } catch (error) {
    console.error('Update operating hours error:', error);
    next(error);
  }
});

// Get operating hours for calendar integration
router.get('/calendar-bounds', authenticate, async (req, res, next) => {
  try {
    const clinicId = req.user.clinicId;

    const params = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const result = await docClient.send(new GetCommand(params));
    const config = result.Item || getDefaultConfiguration(clinicId);
    const operatingHours = config.operatingHours;

    // Calculate the earliest opening time and latest closing time
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    let earliestOpen = '23:59';
    let latestClose = '00:00';

    for (const day of days) {
      if (operatingHours.hours && operatingHours.hours[day] && operatingHours.hours[day].enabled) {
        const openTime = operatingHours.hours[day].openTime;
        const closeTime = operatingHours.hours[day].closeTime;
        
        if (openTime && closeTime) {
          if (openTime < earliestOpen) {
            earliestOpen = openTime;
          }
          if (closeTime > latestClose) {
            latestClose = closeTime;
          }
        }
      }
    }

    // If no days are enabled, use default hours
    if (earliestOpen === '23:59' && latestClose === '00:00') {
      earliestOpen = '09:00';
      latestClose = '17:00';
    }

    res.json({
      calendarBounds: {
        minTime: earliestOpen,
        maxTime: latestClose,
        operatingDays: days.filter(day => operatingHours.hours && operatingHours.hours[day] && operatingHours.hours[day].enabled)
      }
    });
  } catch (error) {
    console.error('Get calendar bounds error:', error);
    next(error);
  }
});

// Update preferences (future extensibility)
router.patch('/preferences', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('taxPreferences.defaultTaxRate').optional().isFloat({ min: 0, max: 1 }),
  body('taxPreferences.taxCalculationMethod').optional().isIn(['inclusive', 'exclusive']),
  body('inventoryCategories').optional().isArray(),
  body('notificationSettings.emailNotifications').optional().isBoolean(),
  body('notificationSettings.smsNotifications').optional().isBoolean(),
  body('notificationSettings.appointmentReminders').optional().isBoolean()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const clinicId = req.user.clinicId;
    const now = new Date().toISOString();

    // Get existing configuration
    const existingParams = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const existing = await docClient.send(new GetCommand(existingParams));
    const baseConfig = existing.Item || getDefaultConfiguration(clinicId);

    // Update only preferences
    const updatedConfig = {
      ...baseConfig,
      preferences: {
        ...baseConfig.preferences,
        ...req.body
      },
      updatedAt: now,
      updatedBy: req.user.userId
    };

    if (!existing.Item) {
      updatedConfig.createdAt = now;
    }

    const params = {
      TableName: 'clinic_configuration',
      Item: updatedConfig
    };

    await docClient.send(new PutCommand(params));

    res.json({ 
      message: 'Preferences updated successfully', 
      configuration: updatedConfig 
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    next(error);
  }
});

// Update inventory categories configuration
router.patch('/inventory-categories', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('enabledCategories').optional().isArray(),
  body('enabledCategories.*.id').optional().isString(),
  body('enabledCategories.*.name').optional().isString().isLength({ min: 1, max: 100 }),
  body('enabledCategories.*.enabled').optional().isBoolean(),
  body('enabledCategories.*.taxPercentage').optional().isFloat({ min: 0, max: 100 }),
  body('customCategories').optional().isArray(),
  body('customCategories.*.id').optional().isString(),
  body('customCategories.*.name').optional().isString().isLength({ min: 1, max: 100 }),
  body('customCategories.*.enabled').optional().isBoolean(),
  body('customCategories.*.taxPercentage').optional().isFloat({ min: 0, max: 100 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const clinicId = req.user.clinicId;
    const now = new Date().toISOString();

    // Get existing configuration
    const existingParams = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const existing = await docClient.send(new GetCommand(existingParams));
    const baseConfig = existing.Item || getDefaultConfiguration(clinicId);

    // Validate custom categories have unique IDs
    if (req.body.customCategories) {
      const customIds = req.body.customCategories.map(cat => cat.id);
      const uniqueIds = new Set(customIds);
      if (customIds.length !== uniqueIds.size) {
        const error = new Error('Custom category IDs must be unique');
        error.statusCode = 400;
        return next(error);
      }
    }

    // Validate that all category names are unique (across enabled and custom categories)
    const allCategories = [
      ...(req.body.enabledCategories || baseConfig.clinicOfferings.inventoryCategories.enabledCategories || []),
      ...(req.body.customCategories || baseConfig.clinicOfferings.inventoryCategories.customCategories || [])
    ];
    
    const categoryNames = allCategories.map(cat => cat.name.toLowerCase().trim());
    const uniqueNames = new Set(categoryNames);
    if (categoryNames.length !== uniqueNames.size) {
      const error = new Error('Category names must be unique');
      error.statusCode = 400;
      return next(error);
    }

    // Update only inventory categories
    const updatedConfig = {
      ...baseConfig,
      clinicOfferings: {
        ...baseConfig.clinicOfferings,
        inventoryCategories: {
          ...baseConfig.clinicOfferings.inventoryCategories,
          ...req.body
        }
      },
      updatedAt: now,
      updatedBy: req.user.userId
    };

    if (!existing.Item) {
      updatedConfig.createdAt = now;
    }

    const params = {
      TableName: 'clinic_configuration',
      Item: updatedConfig
    };

    await docClient.send(new PutCommand(params));

    res.json({ 
      message: 'Inventory categories updated successfully', 
      configuration: updatedConfig 
    });
  } catch (error) {
    console.error('Update inventory categories error:', error);
    next(error);
  }
});

// Update consultation types configuration
router.patch('/consultation-types', [
  authenticate,
  authorize('super_admin', 'clinic_admin'),
  body('enabledTypes').optional().isArray(),
  body('enabledTypes.*.id').optional().isString(),
  body('enabledTypes.*.name').optional().isString().isLength({ min: 1, max: 100 }),
  body('enabledTypes.*.enabled').optional().isBoolean(),
  body('enabledTypes.*.taxPercentage').optional().isFloat({ min: 0, max: 100 }),
  body('customTypes').optional().isArray(),
  body('customTypes.*.id').optional().isString(),
  body('customTypes.*.name').optional().isString().isLength({ min: 1, max: 100 }),
  body('customTypes.*.enabled').optional().isBoolean(),
  body('customTypes.*.taxPercentage').optional().isFloat({ min: 0, max: 100 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const clinicId = req.user.clinicId;
    const now = new Date().toISOString();

    // Get existing configuration
    const existingParams = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const existing = await docClient.send(new GetCommand(existingParams));
    const baseConfig = existing.Item || getDefaultConfiguration(clinicId);

    // Validate custom types have unique IDs
    if (req.body.customTypes) {
      const customIds = req.body.customTypes.map(type => type.id);
      const uniqueIds = new Set(customIds);
      if (customIds.length !== uniqueIds.size) {
        const error = new Error('Custom consultation type IDs must be unique');
        error.statusCode = 400;
        return next(error);
      }
    }

    // Validate that all consultation type names are unique (across enabled and custom types)
    const allTypes = [
      ...(req.body.enabledTypes || baseConfig.clinicOfferings.consultationTypes.enabledTypes || []),
      ...(req.body.customTypes || baseConfig.clinicOfferings.consultationTypes.customTypes || [])
    ];
    
    const typeNames = allTypes.map(type => type.name.toLowerCase().trim());
    const uniqueTypeNames = new Set(typeNames);
    if (typeNames.length !== uniqueTypeNames.size) {
      const error = new Error('Consultation type names must be unique');
      error.statusCode = 400;
      return next(error);
    }

    // Update only consultation types
    const updatedConfig = {
      ...baseConfig,
      clinicOfferings: {
        ...baseConfig.clinicOfferings,
        consultationTypes: {
          ...baseConfig.clinicOfferings.consultationTypes,
          ...req.body
        }
      },
      updatedAt: now,
      updatedBy: req.user.userId
    };

    if (!existing.Item) {
      updatedConfig.createdAt = now;
    }

    const params = {
      TableName: 'clinic_configuration',
      Item: updatedConfig
    };

    await docClient.send(new PutCommand(params));

    res.json({ 
      message: 'Consultation types updated successfully', 
      configuration: updatedConfig 
    });
  } catch (error) {
    console.error('Update consultation types error:', error);
    next(error);
  }
});

// Get enabled inventory categories for dropdowns
router.get('/enabled-inventory-categories', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff')
], async (req, res, next) => {
  try {
    const clinicId = req.user.clinicId;

    const params = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const result = await docClient.send(new GetCommand(params));
    const config = result.Item || getDefaultConfiguration(clinicId);
    const offerings = config.clinicOfferings;

    // Get all enabled categories (default + custom)
    const enabledDefaultCategories = offerings.inventoryCategories.enabledCategories
      .filter(cat => cat.enabled)
      .map(cat => ({ value: cat.id, label: cat.name, taxPercentage: cat.taxPercentage }));

    const enabledCustomCategories = offerings.inventoryCategories.customCategories
      .filter(cat => cat.enabled)
      .map(cat => ({ value: cat.id, label: cat.name, taxPercentage: cat.taxPercentage }));

    const allEnabledCategories = [...enabledDefaultCategories, ...enabledCustomCategories];

    res.json({ categories: allEnabledCategories });
  } catch (error) {
    console.error('Get enabled inventory categories error:', error);
    next(error);
  }
});

// Get enabled consultation types for dropdowns
router.get('/enabled-consultation-types', [
  authenticate,
  authorize('super_admin', 'clinic_admin', 'staff')
], async (req, res, next) => {
  try {
    const clinicId = req.user.clinicId;

    const params = {
      TableName: 'clinic_configuration',
      Key: { clinicId }
    };

    const result = await docClient.send(new GetCommand(params));
    const config = result.Item || getDefaultConfiguration(clinicId);
    const offerings = config.clinicOfferings;

    // Get all enabled types (default + custom)
    const enabledDefaultTypes = offerings.consultationTypes.enabledTypes
      .filter(type => type.enabled)
      .map(type => ({ value: type.id, label: type.name, taxPercentage: type.taxPercentage }));

    const enabledCustomTypes = offerings.consultationTypes.customTypes
      .filter(type => type.enabled)
      .map(type => ({ value: type.id, label: type.name, taxPercentage: type.taxPercentage }));

    const allEnabledTypes = [...enabledDefaultTypes, ...enabledCustomTypes];

    res.json({ consultationTypes: allEnabledTypes });
  } catch (error) {
    console.error('Get enabled consultation types error:', error);
    next(error);
  }
});

module.exports = router;