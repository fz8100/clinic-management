const { logAuditEvent } = require('./auditLog');
const { ensureCorsHeaders } = require('./corsHelper');

// Global error handler middleware
const errorHandler = (err, req, res, next) => {
  // Ensure CORS headers are always present on error responses
  ensureCorsHeaders(req, res);

  console.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    userId: req.user?.userId,
    timestamp: new Date().toISOString()
  });

  // Log security-related errors
  logSecurityError(err, req);

  // Handle specific error types
  if (err.name === 'ValidationError' || err.message.includes('validation failed')) {
    return res.status(400).json({
      error: err.message || 'Validation failed',
      details: err.details || err.message,
      timestamp: new Date().toISOString()
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'Invalid authentication token'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Authentication token expired'
    });
  }

  if (err.code === 'ConditionalCheckFailedException') {
    return res.status(409).json({
      error: 'Resource conflict - item may have been modified'
    });
  }

  if (err.code === 'ResourceNotFoundException') {
    return res.status(404).json({
      error: 'Resource not found'
    });
  }

  if (err.code === 'AccessDeniedException') {
    return res.status(403).json({
      error: 'Access denied to AWS resource'
    });
  }

  // Default error response
  res.status(err.statusCode || 500).json({
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
};

// Log security-related errors
const logSecurityError = async (err, req) => {
  const securityErrors = [
    'JsonWebTokenError',
    'TokenExpiredError',
    'AccessDeniedException',
    'UnauthorizedError'
  ];

  if (securityErrors.includes(err.name) || err.statusCode === 403 || err.statusCode === 401) {
    try {
      await logAuditEvent({
        req,
        res: { statusCode: err.statusCode || 500, dataAccessed: false },
        user: req.user || null,
        error: {
          name: err.name,
          message: err.message,
          type: 'security'
        }
      });
    } catch (logError) {
      console.error('Failed to log security error:', logError);
    }
  }
};

module.exports = {
  errorHandler
};