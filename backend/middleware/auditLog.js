const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { docClient } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// HIPAA-compliant audit logging middleware
const auditLogger = async (req, res, next) => {
  // Store original res.json to intercept responses
  const originalJson = res.json;
  const startTime = Date.now();

  // Override res.json to capture response data
  res.json = function(data) {
    const endTime = Date.now();
    const responseTime = endTime - startTime;

    // Log the request/response after sending response
    setImmediate(async () => {
      try {
        await logAuditEvent({
          req,
          res: {
            statusCode: res.statusCode,
            responseTime,
            dataAccessed: !!data
          },
          user: req.user || null
        });
      } catch (error) {
        console.error('Audit logging error:', error);
      }
    });

    // Call original res.json
    return originalJson.call(this, data);
  };

  next();
};

// Log audit events to DynamoDB
const logAuditEvent = async ({ req, res, user }) => {
  try {
    // Skip health check and other non-sensitive endpoints
    const skipRoutes = ['/health', '/api/auth/refresh'];
    if (skipRoutes.some(route => req.path.includes(route))) {
      return;
    }

    const auditLog = {
      logId: uuidv4(),
      timestamp: new Date().toISOString(),
      userId: user?.userId || 'anonymous',
      userRole: user?.role || 'unknown',
      clinicId: user?.clinicId || null,
      action: `${req.method} ${req.path}`,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      statusCode: res.statusCode,
      responseTime: res.responseTime,
      requestBody: sanitizeRequestBody(req.body),
      queryParams: req.query,
      pathParams: req.params,
      dataAccessed: res.dataAccessed,
      sessionId: req.sessionID || null,
      
      // GDPR compliance fields
      gdprLawfulBasis: determineLawfulBasis(req, user),
      dataSubject: user?.role === 'patient' ? user.userId : null,
      
      // Security fields
      authMethod: req.authMethod || 'jwt',
      mfaUsed: user?.mfaEnabled || false,
      
      // Compliance fields
      hipaaRisk: assessHIPAARisk(req, user),
      
      // Additional metadata
      correlationId: req.headers['x-correlation-id'] || uuidv4(),
      source: 'clinic-management-api'
    };

    const params = {
      TableName: 'clinic_audit_logs',
      Item: auditLog
    };

    await docClient.send(new PutCommand(params));

    // Alert on high-risk activities
    if (auditLog.hipaaRisk === 'HIGH') {
      await alertSecurityTeam(auditLog);
    }

  } catch (error) {
    console.error('Failed to log audit event:', error);
    // Don't throw error to avoid breaking the request flow
  }
};

// Sanitize request body to remove sensitive information
const sanitizeRequestBody = (body) => {
  if (!body || typeof body !== 'object') return body;

  const sensitiveFields = [
    'password', 
    'ssn', 
    'socialSecurityNumber',
    'creditCard',
    'bankAccount',
    'medicalHistory',
    'diagnosis'
  ];

  const sanitized = { ...body };
  
  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });

  return sanitized;
};

// Determine GDPR lawful basis
const determineLawfulBasis = (req, user) => {
  if (!user) return 'legitimate_interest'; // Anonymous access
  
  if (user.role === 'patient') {
    return 'consent'; // Patient consent for their own data
  }
  
  if (['staff', 'clinic_admin', 'super_admin'].includes(user.role)) {
    return 'legitimate_interest'; // Healthcare provision
  }
  
  return 'legitimate_interest';
};

// Assess HIPAA risk level
const assessHIPAARisk = (req, user) => {
  let riskScore = 0;

  // High-risk operations
  const highRiskPaths = ['/patients', '/medical-records', '/diagnoses'];
  if (highRiskPaths.some(path => req.path.includes(path))) {
    riskScore += 30;
  }

  // Bulk data operations
  if (req.method === 'GET' && req.query.limit > 100) {
    riskScore += 20;
  }

  // Admin operations
  if (['super_admin', 'clinic_admin'].includes(user?.role)) {
    riskScore += 10;
  }

  // Failed authentication attempts
  if (req.path.includes('/auth') && req.method === 'POST') {
    riskScore += 15;
  }

  // External IP (not localhost)
  const clientIP = req.ip || req.connection.remoteAddress;
  if (clientIP && !clientIP.includes('127.0.0.1') && !clientIP.includes('localhost')) {
    riskScore += 10;
  }

  if (riskScore >= 40) return 'HIGH';
  if (riskScore >= 20) return 'MEDIUM';
  return 'LOW';
};

// Alert security team for high-risk activities
const alertSecurityTeam = async (auditLog) => {
  try {
    console.warn('HIGH RISK ACTIVITY DETECTED:', {
      logId: auditLog.logId,
      userId: auditLog.userId,
      action: auditLog.action,
      ipAddress: auditLog.ipAddress,
      timestamp: auditLog.timestamp
    });

    // In production, this would send alerts to security monitoring systems
    // Examples: PagerDuty, Slack, email, SIEM systems
    
  } catch (error) {
    console.error('Failed to send security alert:', error);
  }
};

// Query audit logs with filtering
const queryAuditLogs = async (filters = {}) => {
  try {
    let params = {
      TableName: 'clinic_audit_logs'
    };

    if (filters.userId) {
      params.IndexName = 'user-audit-logs-index';
      params.KeyConditionExpression = 'userId = :userId';
      params.ExpressionAttributeValues = {
        ':userId': filters.userId
      };

      if (filters.startDate && filters.endDate) {
        params.KeyConditionExpression += ' AND #timestamp BETWEEN :startDate AND :endDate';
        params.ExpressionAttributeNames = { '#timestamp': 'timestamp' };
        params.ExpressionAttributeValues[':startDate'] = filters.startDate;
        params.ExpressionAttributeValues[':endDate'] = filters.endDate;
      }

      const result = await docClient.send(new QueryCommand(params));
      return result.Items;
    } else {
      // Scan operation for broader searches (expensive, use carefully)
      if (filters.hipaaRisk) {
        params.FilterExpression = 'hipaaRisk = :riskLevel';
        params.ExpressionAttributeValues = {
          ':riskLevel': filters.hipaaRisk
        };
      }

      const result = await docClient.send(new ScanCommand(params));
      return result.Items;
    }
  } catch (error) {
    console.error('Failed to query audit logs:', error);
    throw error;
  }
};

module.exports = {
  auditLogger,
  logAuditEvent,
  queryAuditLogs
};