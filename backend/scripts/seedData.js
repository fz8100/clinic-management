const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { docClient } = require('../config/database');
const { encryptPHI } = require('../utils/encryption');
const { v4: uuidv4 } = require('uuid');

async function seedDemoData() {
  console.log('Seeding demo data...');
  
  const now = new Date().toISOString();
  const hashedPassword = await bcrypt.hash('Demo123!@#', 12);
  
  // Demo clinic ID
  const demoClinicId = uuidv4();
  
  // Demo users
  const users = [
    {
      userId: uuidv4(),
      email: 'admin@clinic.com',
      password: hashedPassword,
      firstName: 'Super',
      lastName: 'Admin',
      role: 'super_admin',
      clinicId: null,
      status: 'active',
      encryptedData: encryptPHI(JSON.stringify({
        phoneNumber: '+1-555-0100',
        dateOfBirth: '1980-01-01'
      })),
      createdAt: now,
      updatedAt: now,
      lastActivity: now,
      mfaEnabled: false,
      loginAttempts: 0,
      lockedUntil: null,
      gdprConsent: true,
      gdprConsentDate: now,
      dataRetentionDate: new Date(Date.now() + (7 * 365 * 24 * 60 * 60 * 1000)).toISOString(),
      passwordChangedAt: now,
      sessionToken: null,
      refreshToken: null
    },
    {
      userId: uuidv4(),
      email: 'clinic@example.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Administrator',
      role: 'clinic_admin',
      clinicId: demoClinicId,
      status: 'active',
      encryptedData: encryptPHI(JSON.stringify({
        phoneNumber: '+1-555-0101',
        dateOfBirth: '1975-05-15'
      })),
      createdAt: now,
      updatedAt: now,
      lastActivity: now,
      mfaEnabled: false,
      loginAttempts: 0,
      lockedUntil: null,
      gdprConsent: true,
      gdprConsentDate: now,
      dataRetentionDate: new Date(Date.now() + (7 * 365 * 24 * 60 * 60 * 1000)).toISOString(),
      passwordChangedAt: now,
      sessionToken: null,
      refreshToken: null
    },
    {
      userId: uuidv4(),
      email: 'staff@example.com',
      password: hashedPassword,
      firstName: 'Dr. Sarah',
      lastName: 'Johnson',
      role: 'staff',
      clinicId: demoClinicId,
      status: 'active',
      encryptedData: encryptPHI(JSON.stringify({
        phoneNumber: '+1-555-0102',
        dateOfBirth: '1985-09-22'
      })),
      createdAt: now,
      updatedAt: now,
      lastActivity: now,
      mfaEnabled: false,
      loginAttempts: 0,
      lockedUntil: null,
      gdprConsent: true,
      gdprConsentDate: now,
      dataRetentionDate: new Date(Date.now() + (7 * 365 * 24 * 60 * 60 * 1000)).toISOString(),
      passwordChangedAt: now,
      sessionToken: null,
      refreshToken: null
    },
    {
      userId: uuidv4(),
      email: 'patient@example.com',
      password: hashedPassword,
      firstName: 'Jane',
      lastName: 'Smith',
      role: 'patient',
      clinicId: demoClinicId,
      status: 'active',
      encryptedData: encryptPHI(JSON.stringify({
        phoneNumber: '+1-555-0103',
        dateOfBirth: '1990-03-10'
      })),
      createdAt: now,
      updatedAt: now,
      lastActivity: now,
      mfaEnabled: false,
      loginAttempts: 0,
      lockedUntil: null,
      gdprConsent: true,
      gdprConsentDate: now,
      dataRetentionDate: new Date(Date.now() + (7 * 365 * 24 * 60 * 60 * 1000)).toISOString(),
      passwordChangedAt: now,
      sessionToken: null,
      refreshToken: null
    }
  ];
  
  try {
    // Insert users
    for (const user of users) {
      const params = {
        TableName: 'clinic_users',
        Item: user
      };
      await docClient.send(new PutCommand(params));
      console.log(`✅ Created ${user.role}: ${user.email}`);
    }

    // Create sample patients
    const patients = [
      {
        patientId: uuidv4(),
        clinicId: demoClinicId,
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        encryptedData: encryptPHI(JSON.stringify({
          phoneNumber: '+1-555-0201',
          dateOfBirth: '1985-01-15',
          address: '123 Main St, City, State 12345',
          emergencyContact: 'Jane Doe - +1-555-0202',
          medicalHistory: 'No known allergies'
        })),
        status: 'active',
        createdAt: now,
        updatedAt: now,
        createdBy: users.find(u => u.role === 'clinic_admin').userId,
        updatedBy: users.find(u => u.role === 'clinic_admin').userId
      },
      {
        patientId: uuidv4(),
        clinicId: demoClinicId,
        firstName: 'Sarah',
        lastName: 'Johnson',
        email: 'sarah.j@example.com',
        encryptedData: encryptPHI(JSON.stringify({
          phoneNumber: '+1-555-0203',
          dateOfBirth: '1990-07-22',
          address: '456 Oak Ave, City, State 12345',
          emergencyContact: 'Mike Johnson - +1-555-0204',
          medicalHistory: 'Allergic to penicillin'
        })),
        status: 'active',
        createdAt: now,
        updatedAt: now,
        createdBy: users.find(u => u.role === 'clinic_admin').userId,
        updatedBy: users.find(u => u.role === 'clinic_admin').userId
      }
    ];

    // Insert patients
    for (const patient of patients) {
      const params = {
        TableName: 'clinic_patients',
        Item: patient
      };
      await docClient.send(new PutCommand(params));
      console.log(`✅ Created patient: ${patient.firstName} ${patient.lastName}`);
    }

    // Create sample invoices
    const invoices = [
      {
        invoiceId: uuidv4(),
        clinicId: demoClinicId,
        patientId: patients[0].patientId,
        patientName: `${patients[0].firstName} ${patients[0].lastName}`,
        invoiceNumber: 'INV-2024-001',
        items: [
          {
            description: 'Consultation',
            quantity: 1,
            unitPrice: 150.00,
            total: 150.00
          }
        ],
        subtotal: 150.00,
        taxRate: 0.08,
        taxAmount: 12.00,
        total: 162.00,
        status: 'sent',
        dueDate: new Date(Date.now() + (30 * 24 * 60 * 60 * 1000)).toISOString(),
        createdAt: now,
        updatedAt: now,
        createdBy: users.find(u => u.role === 'clinic_admin').userId,
        updatedBy: users.find(u => u.role === 'clinic_admin').userId
      },
      {
        invoiceId: uuidv4(),
        clinicId: demoClinicId,
        patientId: patients[1].patientId,
        patientName: `${patients[1].firstName} ${patients[1].lastName}`,
        invoiceNumber: 'INV-2024-002',
        items: [
          {
            description: 'Physical Therapy Session',
            quantity: 1,
            unitPrice: 125.00,
            total: 125.00
          }
        ],
        subtotal: 125.00,
        taxRate: 0.08,
        taxAmount: 10.00,
        total: 135.00,
        status: 'sent',
        dueDate: new Date(Date.now() + (30 * 24 * 60 * 60 * 1000)).toISOString(),
        createdAt: now,
        updatedAt: now,
        createdBy: users.find(u => u.role === 'clinic_admin').userId,
        updatedBy: users.find(u => u.role === 'clinic_admin').userId
      }
    ];

    // Insert invoices
    for (const invoice of invoices) {
      const params = {
        TableName: 'clinic_invoices',
        Item: invoice
      };
      await docClient.send(new PutCommand(params));
      console.log(`✅ Created invoice: ${invoice.invoiceNumber}`);
    }
    
    console.log('\n🎉 Demo data seeded successfully!');
    console.log('\nDemo Login Credentials:');
    console.log('Super Admin: admin@clinic.com');
    console.log('Clinic Admin: clinic@example.com');  
    console.log('Staff: staff@example.com');
    console.log('Patient: patient@example.com');
    console.log('Password (all): Demo123!@#');
    
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
  
  process.exit(0);
}

seedDemoData();