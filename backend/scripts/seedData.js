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
      await docClient.put(params).promise();
      console.log(`✅ Created ${user.role}: ${user.email}`);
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