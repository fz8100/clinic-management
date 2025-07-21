const express = require('express');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

// Get payments
router.get('/', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res) => {
  try {
    const { clinicId } = req.query;
    const params = {
      TableName: 'clinic_payments',
      IndexName: 'clinic-payments-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': clinicId || req.user.clinicId
      }
    };

    const result = await docClient.query(params).promise();
    res.json({ payments: result.Items });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve payments' });
  }
});

module.exports = router;