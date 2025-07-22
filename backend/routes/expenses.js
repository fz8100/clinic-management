const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

// Get expenses
router.get('/', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res) => {
  try {
    const { clinicId } = req.query;
    const params = {
      TableName: 'clinic_expenses',
      IndexName: 'clinic-expenses-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': clinicId || req.user.clinicId
      }
    };

    const result = await docClient.send(new QueryCommand(params));
    res.json({ expenses: result.Items });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve expenses' });
  }
});

module.exports = router;