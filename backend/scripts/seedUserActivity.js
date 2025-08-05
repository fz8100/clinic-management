require('dotenv').config();
const { docClient } = require('../config/database');
const { PutCommand, QueryCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');

async function seedUserActivity() {
  try {
    console.log('🌱 Starting user activity seeding...');

    // Get some existing users to create activity for
    const usersQuery = {
      TableName: 'clinic_users',
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: {
        ':email': 'staff@example.com'
      }
    };

    const usersResult = await docClient.send(new QueryCommand(usersQuery));
    if (!usersResult.Items || usersResult.Items.length === 0) {
      console.log('❌ No staff user found. Please run seed data first.');
      return;
    }

    const staffUser = usersResult.Items[0];
    const userId = staffUser.userId;

    // Create sample activities for the past week
    const now = new Date();
    const activities = [];

    // Today's activities
    activities.push({
      id: uuidv4(),
      userId: userId,
      action: 'Profile Updated',
      description: 'Updated personal information and contact details',
      type: 'profile_update',
      timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      metadata: { section: 'personal_info' },
      createdBy: userId
    });

    activities.push({
      id: uuidv4(),
      userId: userId,
      action: 'Login',
      description: 'Signed in from Chrome on Windows',
      type: 'login',
      timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      metadata: { browser: 'Chrome', os: 'Windows' },
      createdBy: userId
    });

    // Yesterday's activities
    activities.push({
      id: uuidv4(),
      userId: userId,
      action: 'Patient Consultation',
      description: 'Completed consultation with patient John Doe',
      type: 'patient_interaction',
      timestamp: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      metadata: { patientId: 'john-doe-id', appointmentType: 'consultation' },
      createdBy: userId
    });

    activities.push({
      id: uuidv4(),
      userId: userId,
      action: 'Profile Picture Updated',
      description: 'Changed profile picture',
      type: 'profile_update',
      timestamp: new Date(now.getTime() - 26 * 60 * 60 * 1000).toISOString(), // 1 day 2 hours ago
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      metadata: { imageSize: '2.3MB', format: 'JPEG' },
      createdBy: userId
    });

    // Two days ago
    activities.push({
      id: uuidv4(),
      userId: userId,
      action: 'Appointment Scheduled',
      description: 'Scheduled follow-up appointment with patient',
      type: 'appointment',
      timestamp: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString(), // 2 days ago
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      metadata: { appointmentType: 'follow-up', duration: 30 },
      createdBy: userId
    });

    activities.push({
      id: uuidv4(),
      userId: userId,
      action: 'Login',
      description: 'Signed in from Safari on iOS',
      type: 'login',
      timestamp: new Date(now.getTime() - 50 * 60 * 60 * 1000).toISOString(), // 2 days 2 hours ago
      ipAddress: '10.0.0.45',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
      metadata: { browser: 'Safari', os: 'iOS', device: 'iPhone' },
      createdBy: userId
    });

    // One week ago
    activities.push({
      id: uuidv4(),
      userId: userId,
      action: 'Password Changed',
      description: 'Security settings updated - password changed',
      type: 'profile_update',
      timestamp: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week ago
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      metadata: { securityEvent: 'password_change' },
      createdBy: userId
    });

    activities.push({
      id: uuidv4(),
      userId: userId,
      action: 'System Notification',
      description: 'Received notification about upcoming appointment',
      type: 'system',
      timestamp: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(), // 8 days ago
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      metadata: { notificationType: 'appointment_reminder' },
      createdBy: 'system'
    });

    // Insert all activities
    console.log(`📝 Creating ${activities.length} sample activities for user ${staffUser.firstName} ${staffUser.lastName}...`);

    for (const activity of activities) {
      const params = {
        TableName: 'user_activity',
        Item: activity
      };

      await docClient.send(new PutCommand(params));
      console.log(`✅ Created activity: ${activity.action} (${activity.type})`);
    }

    console.log('✅ User activity seeding completed successfully!');
    console.log(`Created ${activities.length} sample activities for testing.`);

  } catch (error) {
    console.error('❌ Error seeding user activity:', error);
    throw error;
  }
}

if (require.main === module) {
  seedUserActivity()
    .then(() => {
      console.log('User activity seeding completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedUserActivity };