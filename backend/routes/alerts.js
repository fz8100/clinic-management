const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

// Get alerts for clinic
router.get('/', [
  authenticate, 
  authorize('super_admin', 'clinic_admin', 'staff')
], async (req, res) => {
  try {
    const { clinicId } = req.query;
    const targetClinicId = clinicId || req.user.clinicId;
    
    // Authorization check
    if (req.user.role !== 'super_admin' && req.user.clinicId !== targetClinicId) {
      return res.status(403).json({ error: 'Access denied to this clinic' });
    }

    // Get alerts - we'll generate them based on system data for now
    const alerts = [];

    // Check inventory for low stock
    const inventoryParams = {
      TableName: 'clinic_inventory',
      IndexName: 'clinic-inventory-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': targetClinicId
      }
    };

    const inventoryResult = await docClient.send(new QueryCommand(inventoryParams));
    
    inventoryResult.Items?.forEach(item => {
      if (item.quantity <= item.minimumStock && item.status === 'active') {
        alerts.push({
          alertId: uuidv4(),
          type: 'inventory',
          severity: item.quantity === 0 ? 'critical' : 'warning',
          title: item.quantity === 0 ? 'Out of stock' : 'Low inventory alert',
          description: `${item.productName} is ${item.quantity === 0 ? 'out of stock' : `running low (${item.quantity} left)`}`,
          actionText: 'Order',
          actionUrl: '/clinic-admin/inventory',
          createdAt: new Date().toISOString(),
          isRead: false
        });
      }
    });

    // Check for upcoming appointments without staff assignment
    const appointmentsParams = {
      TableName: 'clinic_appointments',
      IndexName: 'clinic-appointments-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': targetClinicId
      }
    };

    const appointmentsResult = await docClient.send(new QueryCommand(appointmentsParams));
    
    const upcomingUnassigned = appointmentsResult.Items?.filter(apt => {
      const aptDate = new Date(apt.appointmentDate);
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      return aptDate >= new Date() && aptDate <= tomorrow && !apt.staffId;
    });

    if (upcomingUnassigned && upcomingUnassigned.length > 0) {
      alerts.push({
        alertId: uuidv4(),
        type: 'appointments',
        severity: 'warning',
        title: 'Unassigned appointments',
        description: `${upcomingUnassigned.length} upcoming appointments need staff assignment`,
        actionText: 'Assign',
        actionUrl: '/clinic-admin/appointments',
        createdAt: new Date().toISOString(),
        isRead: false
      });
    }

    // Check for overdue invoices
    const invoicesParams = {
      TableName: 'clinic_invoices',
      IndexName: 'clinic-invoices-index',
      KeyConditionExpression: 'clinicId = :clinicId',
      ExpressionAttributeValues: {
        ':clinicId': targetClinicId
      }
    };

    const invoicesResult = await docClient.send(new QueryCommand(invoicesParams));
    
    const overdueInvoices = invoicesResult.Items?.filter(invoice => {
      const dueDate = new Date(invoice.dueDate);
      return dueDate < new Date() && invoice.status !== 'paid';
    });

    if (overdueInvoices && overdueInvoices.length > 0) {
      alerts.push({
        alertId: uuidv4(),
        type: 'financial',
        severity: 'warning',
        title: 'Overdue invoices',
        description: `${overdueInvoices.length} invoices are overdue and need follow-up`,
        actionText: 'Review',
        actionUrl: '/clinic-admin/invoices',
        createdAt: new Date().toISOString(),
        isRead: false
      });
    }

    // Sort alerts by severity and creation date
    alerts.sort((a, b) => {
      const severityOrder = { 'critical': 3, 'warning': 2, 'info': 1 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[b.severity] - severityOrder[a.severity];
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    res.json({ alerts, count: alerts.length });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Failed to retrieve alerts' });
  }
});

module.exports = router;