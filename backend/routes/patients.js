const express = require('express');
const { docClient } = require('../config/database');
const { authenticate, authorize, authorizePatientAccess } = require('../middleware/auth');
const router = express.Router();

// Get patients (with proper authorization)
router.get('/', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res) => {
  try {
    const { clinicId } = req.query;
    const user = req.user;
    
    const params = {
      TableName: 'clinic_patients',
      IndexName: 'clinic-patients-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': user.role === 'super_admin' ? clinicId || user.clinicId : user.clinicId
      }
    };

    const result = await docClient.query(params).promise();
    res.json({ patients: result.Items });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve patients' });
  }
});

module.exports = router;