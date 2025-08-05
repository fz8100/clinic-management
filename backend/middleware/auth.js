const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const jwt = require('jsonwebtoken');
const { docClient } = require('../config/database');
const { encryptPHI, decryptPHI } = require('../utils/encryption');

// Authentication middleware
const authenticate = async (req, res, next) => {
  try {

    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      const error = new Error('Access denied. No token provided.');
      error.statusCode = 401;
      return next(error);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const params = {
      TableName: 'clinic_users',
      Key: { userId: decoded.userId }
    };

    let result;
    try {
      result = await docClient.send(new GetCommand(params));
    } catch (dbError) {
      console.error('Database connection error:', dbError.message);
      const error = new Error('Database connection unavailable. Please try again later.');
      error.statusCode = 503;
      return next(error);
    }
    
    if (!result.Item) {
      const error = new Error('Invalid token.');
      error.statusCode = 401;
      return next(error);
    }

    const user = result.Item;
    
    // Check if user is active
    if (user.status !== 'active') {
      const error = new Error('Account is inactive.');
      error.statusCode = 401;
      return next(error);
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
    const authError = new Error('Invalid token.');
    authError.statusCode = 401;
    next(authError);
  }
};

// Authorization middleware for role-based access
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      const error = new Error('Access denied. User not authenticated.');
      error.statusCode = 401;
      return next(error);
    }

    if (!roles.includes(req.user.role)) {
      const error = new Error('Access denied. Insufficient permissions.');
      error.statusCode = 403;
      error.userRole = req.user.role;
      error.requiredRoles = roles;
      return next(error);
    }

    next();
  };
};

// Permission-based authorization middleware
const authorizePermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      const error = new Error('Access denied. User not authenticated.');
      error.statusCode = 401;
      return next(error);
    }

    const user = req.user;
    
    // Super admin and clinic admin have all permissions
    if (['super_admin', 'clinic_admin'].includes(user.role)) {
      return next();
    }

    // Check if user has the required permissions
    const userPermissions = user.permissions || [];
    const hasPermission = requiredPermissions.some(permission => 
      userPermissions.includes(permission)
    );

    if (!hasPermission) {
      const error = new Error('Access denied. Insufficient permissions.');
      error.statusCode = 403;
      error.userRole = user.role;
      error.userPermissions = userPermissions;
      error.requiredPermissions = requiredPermissions;
      return next(error);
    }

    next();
  };
};

// Combined authorization middleware (role OR permission)
const authorizeRoleOrPermission = (roles = [], permissions = []) => {
  return (req, res, next) => {
    if (!req.user) {
      const error = new Error('Access denied. User not authenticated.');
      error.statusCode = 401;
      return next(error);
    }

    const user = req.user;
    
    // Check role-based access
    if (roles.length > 0 && roles.includes(user.role)) {
      return next();
    }

    // Check permission-based access
    if (permissions.length > 0) {
      const userPermissions = user.permissions || [];
      const hasPermission = permissions.some(permission => 
        userPermissions.includes(permission)
      );
      
      if (hasPermission) {
        return next();
      }
    }

    const error = new Error('Access denied. Insufficient permissions.');
    error.statusCode = 403;
    error.userRole = user.role;
    error.requiredRoles = roles;
    error.requiredPermissions = permissions;
    return next(error);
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
      const error = new Error('Access denied. User does not belong to this clinic.');
      error.statusCode = 403;
      return next(error);
    }

    next();
  } catch (error) {
    console.error('Clinic authorization error:', error);
    const authError = new Error('Authorization check failed.');
    authError.statusCode = 500;
    next(authError);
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
        const error = new Error('Access denied. Staff not assigned to this patient.');
        error.statusCode = 403;
        return next(error);
      }
    }

    // Patients can only access their own data
    if (user.role === 'patient' && user.userId !== patientId) {
      const error = new Error('Access denied. Patients can only access their own data.');
      error.statusCode = 403;
      return next(error);
    }

    next();
  } catch (error) {
    console.error('Patient authorization error:', error);
    const authError = new Error('Authorization check failed.');
    authError.statusCode = 500;
    next(authError);
  }
};

// Session timeout middleware (HIPAA requirement)
const checkSessionTimeout = (req, res, next) => {
  const user = req.user;
  const now = Date.now();
  const sessionTimeout = 30 * 60 * 1000; // 30 minutes

  if (user.lastActivity && (now - user.lastActivity) > sessionTimeout) {
    const error = new Error('Session expired. Please log in again.');
    error.statusCode = 401;
    return next(error);
  }

  // Update last activity
  user.lastActivity = now;
  next();
};

module.exports = {
  authenticate,
  authorize,
  authorizePermission,
  authorizeRoleOrPermission,
  authorizeClinicAccess,
  authorizePatientAccess,
  checkSessionTimeout
};