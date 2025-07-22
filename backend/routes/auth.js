const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { QueryCommand, PutCommand, GetCommand, UpdateCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { encryptPHI, generateSecureToken } = require('../utils/encryption');
const { authenticate } = require('../middleware/auth');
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
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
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
      return res.status(400).json({ error: 'User with this email already exists' });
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
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login user
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 1 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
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
      return res.status(401).json({ error: 'Invalid credentials' });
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
      
      return res.status(401).json({ error: 'Invalid credentials' });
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
    res.status(500).json({ error: 'Login failed' });
  }
});

// Refresh token
router.post('/refresh', [
  body('refreshToken').isLength({ min: 1 })
], async (req, res) => {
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
    res.status(500).json({ error: 'Token refresh failed' });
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
    res.status(500).json({ error: 'Logout failed' });
  }
});

// Change password
router.post('/change-password', [
  authenticate,
  body('currentPassword').isLength({ min: 1 }),
  body('newPassword').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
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
    res.status(500).json({ error: 'Password change failed' });
  }
});

// Get current user profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const { password, encryptedData, refreshToken, ...safeUser } = req.user;
    res.json({ user: safeUser });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

module.exports = router;