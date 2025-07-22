const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const jwt = require('jsonwebtoken');
const { docClient } = require('../config/database');
const { encryptPHI, decryptPHI } = require('../utils/encryption');

// Authentication middleware
const authenticate = async (req, res, next) => {
  try {

    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const params = {
      TableName: 'clinic_users',
      Key: { userId: decoded.userId }
    };

    const result = await docClient.send(new GetCommand(params));
    
    if (!result.Item) {
      return res.status(401).json({ error: 'Invalid token.' });
    }

    const user = result.Item;
    
    // Check if user is active
    if (user.status !== 'active') {
      return res.status(401).json({ error: 'Account is inactive.' });
    }

    // Decrypt sensitive information (safely handle missing data)
    if (user.encryptedData) {
      try {
        user.decryptedData = decryptPHI(user.encryptedData);
      } catch (error) {
        console.warn('Failed to decrypt user data:', error.message);
        user.decryptedData = null;
      }
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(401).json({ error: 'Invalid token.' });
  }
};

// Authorization middleware for role-based access
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Access denied. User not authenticated.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Access denied. Insufficient permissions.',
        userRole: req.user.role,
        requiredRoles: roles
      });
    }

    next();
  };
};

// Clinic access authorization
const authorizeClinicAccess = async (req, res, next) => {
  try {
    const { clinicId } = req.params;
    const user = req.user;

    // Super admin can access all clinics
    if (user.role === 'super_admin') {
      return next();
    }

    // Check if user belongs to the clinic
    if (user.clinicId !== clinicId) {
      return res.status(403).json({ 
        error: 'Access denied. User does not belong to this clinic.' 
      });
    }

    next();
  } catch (error) {
    console.error('Clinic authorization error:', error);
    res.status(500).json({ error: 'Authorization check failed.' });
  }
};

// Patient data access authorization (HIPAA compliance)
const authorizePatientAccess = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const user = req.user;

    // Super admin and clinic admin can access all patients in their clinic
    if (['super_admin', 'clinic_admin'].includes(user.role)) {
      return next();
    }

    // Staff can only access patients they are assigned to
    if (user.role === 'staff') {
      // Check if staff is assigned to this patient
      const params = {
        TableName: 'clinic_appointments',
        IndexName: 'staff-appointments-index',
        KeyConditionExpression: 'staffId = :staffId',
        FilterExpression: 'patientId = :patientId',
        ExpressionAttributeValues: {
          ':staffId': user.userId,
          ':patientId': patientId
        }
      };

      const result = await docClient.send(new QueryCommand(params));
      
      if (result.Items.length === 0) {
        return res.status(403).json({ 
          error: 'Access denied. Staff not assigned to this patient.' 
        });
      }
    }

    // Patients can only access their own data
    if (user.role === 'patient' && user.userId !== patientId) {
      return res.status(403).json({ 
        error: 'Access denied. Patients can only access their own data.' 
      });
    }

    next();
  } catch (error) {
    console.error('Patient authorization error:', error);
    res.status(500).json({ error: 'Authorization check failed.' });
  }
};

// Session timeout middleware (HIPAA requirement)
const checkSessionTimeout = (req, res, next) => {
  const user = req.user;
  const now = Date.now();
  const sessionTimeout = 30 * 60 * 1000; // 30 minutes

  if (user.lastActivity && (now - user.lastActivity) > sessionTimeout) {
    return res.status(401).json({ 
      error: 'Session expired. Please log in again.' 
    });
  }

  // Update last activity
  user.lastActivity = now;
  next();
};

module.exports = {
  authenticate,
  authorize,
  authorizeClinicAccess,
  authorizePatientAccess,
  checkSessionTimeout
};