const express = require('express');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

// Get staff members
router.get('/', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res) => {
  try {
    const params = {
      TableName: 'clinic_users',
      IndexName: 'role-index',
      KeyConditionExpression: 'role = :role',
      ExpressionAttributeValues: {
        ':role': 'staff'
      }
    };

    const result = await docClient.query(params).promise();
    const staff = result.Items.map(({ password, encryptedData, refreshToken, ...user }) => user);
    
    res.json({ staff });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve staff' });
  }
});

module.exports = router;