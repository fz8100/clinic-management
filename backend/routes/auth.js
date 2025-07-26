const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { QueryCommand, PutCommand, GetCommand, UpdateCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { encryptPHI, generateSecureToken } = require('../utils/encryption');
const { authenticate } = require('../middleware/auth');
const { sendEmail } = require('../config/email');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Register user
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/),
  body('firstName').isLength({ min: 1 }).trim(),
  body('lastName').isLength({ min: 1 }).trim(),
  body('role').isIn(['super_admin', 'clinic_admin', 'staff', 'patient']),
  body('clinicId').optional().isUUID()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { email, password, firstName, lastName, role, clinicId, phoneNumber, dateOfBirth } = req.body;

    // Check if user already exists
    const existingUserParams = {
      TableName: 'clinic_users',
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: {
        ':email': email
      }
    };

    const existingUser = await docClient.send(new QueryCommand(existingUserParams));
    if (existingUser.Items.length > 0) {
      const error = new Error('User with this email already exists');
      error.statusCode = 400;
      return next(error);
    }

    // Hash password
    const saltRounds = 12; // High salt rounds for healthcare security
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const userId = uuidv4();
    const now = new Date().toISOString();

    // Encrypt sensitive data
    const sensitiveData = {
      phoneNumber: phoneNumber || null,
      dateOfBirth: dateOfBirth || null
    };

    const user = {
      userId,
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role,
      clinicId: clinicId || null,
      status: 'pending', // Requires admin approval for HIPAA compliance
      encryptedData: encryptPHI(JSON.stringify(sensitiveData)),
      createdAt: now,
      updatedAt: now,
      lastActivity: now,
      mfaEnabled: false,
      loginAttempts: 0,
      lockedUntil: null,
      
      // GDPR compliance fields
      gdprConsent: true,
      gdprConsentDate: now,
      dataRetentionDate: new Date(Date.now() + (7 * 365 * 24 * 60 * 60 * 1000)).toISOString(), // 7 years
      
      // Security fields
      passwordChangedAt: now,
      sessionToken: null,
      refreshToken: null
    };

    const params = {
      TableName: 'clinic_users',
      Item: user
    };

    await docClient.send(new PutCommand(params));

    // Remove sensitive data from response
    const { password: pwd, encryptedData, ...safeUser } = user;

    res.status(201).json({
      message: 'User registered successfully. Account pending approval.',
      user: safeUser
    });

  } catch (error) {
    console.error('Registration error:', error);
    next(error);
  }
});

// Login user
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 1 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { email, password } = req.body;

    // Get user from database
    const params = {
      TableName: 'clinic_users',
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: {
        ':email': email
      }
    };

    const result = await docClient.send(new QueryCommand(params));
    
    if (result.Items.length === 0) {
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      return next(error);
    }

    const user = result.Items[0];

    // Check if account is locked
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      return res.status(423).json({ 
        error: 'Account is temporarily locked due to multiple failed login attempts',
        lockedUntil: user.lockedUntil
      });
    }

    // Check if account is active
    if (user.status !== 'active') {
      return res.status(403).json({ 
        error: 'Account is not active. Please contact administrator.',
        status: user.status
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      // Increment login attempts
      const loginAttempts = (user.loginAttempts || 0) + 1;
      const updateParams = {
        TableName: 'clinic_users',
        Key: { userId: user.userId },
        UpdateExpression: 'SET loginAttempts = :attempts',
        ExpressionAttributeValues: {
          ':attempts': loginAttempts
        }
      };

      // Lock account after 5 failed attempts
      if (loginAttempts >= 5) {
        const lockDuration = 30 * 60 * 1000; // 30 minutes
        updateParams.UpdateExpression += ', lockedUntil = :lockedUntil';
        updateParams.ExpressionAttributeValues[':lockedUntil'] = new Date(Date.now() + lockDuration).toISOString();
      }

      await docClient.send(new UpdateCommand(updateParams));
      
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      return next(error);
    }

    // Generate tokens
    const tokenPayload = {
      userId: user.userId,
      email: user.email,
      role: user.role,
      clinicId: user.clinicId
    };

    const accessToken = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });

    const refreshToken = generateSecureToken(32);
    
    // Update user login info
    const now = new Date().toISOString();
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId: user.userId },
      UpdateExpression: 'SET lastActivity = :now, loginAttempts = :zero, lockedUntil = :null, refreshToken = :refreshToken',
      ExpressionAttributeValues: {
        ':now': now,
        ':zero': 0,
        ':null': null,
        ':refreshToken': refreshToken
      }
    };

    await docClient.send(new UpdateCommand(updateParams));

    // Remove sensitive data from response
    const { password: pwd, encryptedData, refreshToken: rt, ...safeUser } = user;

    res.json({
      message: 'Login successful',
      user: safeUser,
      accessToken,
      refreshToken,
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });

  } catch (error) {
    console.error('Login error:', error);
    next(error);
  }
});

// Refresh token
router.post('/refresh', [
  body('refreshToken').isLength({ min: 1 })
], async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    // Find user with this refresh token
    const params = {
      TableName: 'clinic_users',
      FilterExpression: 'refreshToken = :refreshToken',
      ExpressionAttributeValues: {
        ':refreshToken': refreshToken
      }
    };

    const result = await docClient.send(new ScanCommand(params));
    
    if (result.Items.length === 0) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const user = result.Items[0];

    // Check if user is still active
    if (user.status !== 'active') {
      return res.status(403).json({ error: 'Account is not active' });
    }

    // Generate new tokens
    const tokenPayload = {
      userId: user.userId,
      email: user.email,
      role: user.role,
      clinicId: user.clinicId
    };

    const accessToken = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });

    const newRefreshToken = generateSecureToken(32);

    // Update refresh token in database
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId: user.userId },
      UpdateExpression: 'SET refreshToken = :refreshToken, lastActivity = :now',
      ExpressionAttributeValues: {
        ':refreshToken': newRefreshToken,
        ':now': new Date().toISOString()
      }
    };

    await docClient.send(new UpdateCommand(updateParams));

    res.json({
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    next(error);
  }
});

// Logout
router.post('/logout', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Clear refresh token
    const params = {
      TableName: 'clinic_users',
      Key: { userId },
      UpdateExpression: 'SET refreshToken = :null',
      ExpressionAttributeValues: {
        ':null': null
      }
    };

    await docClient.send(new UpdateCommand(params));

    res.json({ message: 'Logged out successfully' });

  } catch (error) {
    console.error('Logout error:', error);
    next(error);
  }
});

// Change password
router.post('/change-password', [
  authenticate,
  body('currentPassword').isLength({ min: 1 }),
  body('newPassword').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { currentPassword, newPassword } = req.body;
    const userId = req.user.userId;

    // Get current user data
    const params = {
      TableName: 'clinic_users',
      Key: { userId }
    };

    const result = await docClient.send(new GetCommand(params));
    const user = result.Item;

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId },
      UpdateExpression: 'SET password = :password, passwordChangedAt = :now, refreshToken = :null',
      ExpressionAttributeValues: {
        ':password': hashedNewPassword,
        ':now': new Date().toISOString(),
        ':null': null
      }
    };

    await docClient.send(new UpdateCommand(updateParams));

    res.json({ message: 'Password changed successfully' });

  } catch (error) {
    console.error('Password change error:', error);
    next(error);
  }
});

// Get current user profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const { password, encryptedData, refreshToken, ...safeUser } = req.user;
    res.json({ user: safeUser });
  } catch (error) {
    console.error('Profile fetch error:', error);
    next(error);
  }
});

// Forgot password - send reset email
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 400;
      error.details = errors.array();
      return next(error);
    }

    const { email } = req.body;

    // Get user from database
    const params = {
      TableName: 'clinic_users',
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: {
        ':email': email
      }
    };

    const result = await docClient.send(new QueryCommand(params));
    
    // Always return success for security (don't reveal if email exists)
    if (result.Items.length === 0) {
      return res.json({ 
        message: 'If an account with this email exists, we have sent a password reset link.' 
      });
    }

    const user = result.Items[0];

    // Check if user is active
    if (user.status !== 'active') {
      return res.json({ 
        message: 'If an account with this email exists, we have sent a password reset link.' 
      });
    }

    // Generate password reset token
    const resetToken = generateSecureToken(32);
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour

    // Save reset token to database
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId: user.userId },
      UpdateExpression: 'SET passwordResetToken = :token, passwordResetExpiry = :expiry',
      ExpressionAttributeValues: {
        ':token': resetToken,
        ':expiry': resetTokenExpiry
      }
    };

    await docClient.send(new UpdateCommand(updateParams));

    // Send reset email
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/reset-password?token=${resetToken}`;
    const userName = `${user.firstName} ${user.lastName}`;

    const emailResult = await sendEmail(email, 'passwordReset', resetLink, userName);

    if (!emailResult.success) {
      console.error('Failed to send reset email:', emailResult.error);
      return res.status(500).json({ error: 'Failed to send reset email' });
    }

    // Log the preview URL in development
    if (process.env.NODE_ENV === 'development' && emailResult.previewUrl) {
      console.log('🔗 Password reset email preview:', emailResult.previewUrl);
    }

    res.json({ 
      message: 'If an account with this email exists, we have sent a password reset link.',
      ...(process.env.NODE_ENV === 'development' && { previewUrl: emailResult.previewUrl })
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    next(error);
  }
});

// Reset password with token
router.post('/reset-password', [
  body('token').isLength({ min: 32, max: 64 }).isAlphanumeric(),
  body('newPassword').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Invalid token or password format',
        errors: errors.array() 
      });
    }

    const { token, newPassword } = req.body;

    // Find user with this reset token
    const params = {
      TableName: 'clinic_users',
      FilterExpression: 'passwordResetToken = :token AND passwordResetExpiry > :now',
      ExpressionAttributeValues: {
        ':token': token,
        ':now': new Date().toISOString()
      }
    };

    const result = await docClient.send(new ScanCommand(params));
    
    if (result.Items.length === 0) {
      return res.status(400).json({ 
        error: 'Invalid or expired reset token. Please request a new password reset.' 
      });
    }

    const user = result.Items[0];

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update password and clear reset token
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId: user.userId },
      UpdateExpression: 'SET password = :password, passwordChangedAt = :now, passwordResetToken = :null, passwordResetExpiry = :null, refreshToken = :null',
      ExpressionAttributeValues: {
        ':password': hashedNewPassword,
        ':now': new Date().toISOString(),
        ':null': null
      }
    };

    await docClient.send(new UpdateCommand(updateParams));

    res.json({ 
      message: 'Password has been reset successfully. You can now login with your new password.' 
    });

  } catch (error) {
    console.error('Reset password error:', error);
    next(error);
  }
});

// Verify reset token (for frontend to check if token is valid)
router.get('/verify-reset-token/:token', async (req, res) => {
  try {
    const { token } = req.params;

    if (!token || token.length < 32) {
      return res.status(400).json({ valid: false, error: 'Invalid token format' });
    }

    // Find user with this reset token
    const params = {
      TableName: 'clinic_users',
      FilterExpression: 'passwordResetToken = :token AND passwordResetExpiry > :now',
      ExpressionAttributeValues: {
        ':token': token,
        ':now': new Date().toISOString()
      }
    };

    const result = await docClient.send(new ScanCommand(params));
    
    if (result.Items.length === 0) {
      return res.json({ 
        valid: false, 
        error: 'Invalid or expired reset token' 
      });
    }

    const user = result.Items[0];
    const expiryDate = new Date(user.passwordResetExpiry);
    const remainingMinutes = Math.floor((expiryDate - new Date()) / (1000 * 60));

    res.json({ 
      valid: true,
      expiresIn: remainingMinutes,
      userName: `${user.firstName} ${user.lastName}`
    });

  } catch (error) {
    console.error('Verify reset token error:', error);
    next(error);
  }
});

module.exports = router;