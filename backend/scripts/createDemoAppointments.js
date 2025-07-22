const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
require('dotenv').config();
const { docClient } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

async function createDemoAppointments() {
  console.log('🎯 Creating demo appointments...');
  
  // Get the staff user ID
  const staffQuery = {
    TableName: 'clinic_users',
    IndexName: 'email-index',
    KeyConditionExpression: 'email = :email',
    ExpressionAttributeValues: { ':email': 'staff@example.com' }
  };
  
  const staffResult = await docClient.send(new QueryCommand(staffQuery);
  if (!staffResult.Items || staffResult.Items.length === 0) {
    console.log('❌ Staff user not found');
    return;
  }
  
  const staff = staffResult.Items[0];
  const now = new Date();
  
  // Create demo patients first
  const patientIds = [];
  for (let i = 0; i < 6; i++) {
    const patientId = uuidv4();
    patientIds.push(patientId);
    
    await docClient.send(new PutCommand({
      TableName: 'clinic_patients',
      Item: {
        patientId,
        clinicId: staff.clinicId,
        firstName: `Patient${i + 1}`,
        lastName: 'Demo',
        email: `patient${i + 1}@demo.com`,
        phoneNumber: `555-010${i + 1}`,
        dateOfBirth: '1990-01-01',
        gender: i % 2 === 0 ? 'male' : 'female',
        address: `123 Demo Street ${i + 1}`,
        medicalHistory: 'Demo medical history',
        status: 'active',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        createdBy: staff.userId
      }
    });
  }
  
  // Create demo appointments for different time periods
  const appointments = [
    // Past appointments
    {
      appointmentId: uuidv4(),
      patientId: patientIds[0],
      staffId: staff.userId,
      clinicId: staff.clinicId,
      appointmentDate: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week ago
      duration: 30,
      type: 'consultation',
      status: 'completed',
      notes: 'Regular checkup completed successfully',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: staff.userId
    },
    {
      appointmentId: uuidv4(),
      patientId: patientIds[1],
      staffId: staff.userId,
      clinicId: staff.clinicId,
      appointmentDate: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
      duration: 45,
      type: 'follow-up',
      status: 'completed',
      notes: 'Follow-up visit completed',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: staff.userId
    },
    // Today's appointments
    {
      appointmentId: uuidv4(),
      patientId: patientIds[2],
      staffId: staff.userId,
      clinicId: staff.clinicId,
      appointmentDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0).toISOString(), // Today at 10:00
      duration: 30,
      type: 'consultation',
      status: 'scheduled',
      notes: 'New patient consultation',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: staff.userId
    },
    {
      appointmentId: uuidv4(),
      patientId: patientIds[3],
      staffId: staff.userId,
      clinicId: staff.clinicId,
      appointmentDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 30).toISOString(), // Today at 14:30
      duration: 60,
      type: 'procedure',
      status: 'confirmed',
      notes: 'Procedure appointment',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: staff.userId
    },
    // Future appointments
    {
      appointmentId: uuidv4(),
      patientId: patientIds[4],
      staffId: staff.userId,
      clinicId: staff.clinicId,
      appointmentDate: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days from now
      duration: 30,
      type: 'checkup',
      status: 'scheduled',
      notes: 'Routine health checkup',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: staff.userId
    },
    {
      appointmentId: uuidv4(),
      patientId: patientIds[5],
      staffId: staff.userId,
      clinicId: staff.clinicId,
      appointmentDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week from now
      duration: 45,
      type: 'consultation',
      status: 'scheduled',
      notes: 'Follow-up consultation',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: staff.userId
    }
  ];
  
  for (const appointment of appointments) {
    try {
      await docClient.send(new PutCommand({
        TableName: 'clinic_appointments',
        Item: appointment
      });
      console.log(`✅ Created appointment: ${appointment.type} on ${new Date(appointment.appointmentDate).toLocaleDateString()}`);
    } catch (error) {
      console.error(`❌ Error creating appointment: ${error.message}`);
    }
  }
  
  console.log('\n🎉 Demo appointments and patients created successfully!');
  console.log(`📊 Created ${patientIds.length} patients and ${appointments.length} appointments for staff user`);
}

createDemoAppointments().then(() => process.exit(0)).catch(err => { 
  console.error('Error:', err); 
  process.exit(1); 
});