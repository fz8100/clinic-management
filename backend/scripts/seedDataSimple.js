const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { docClient } = require("../config/database");
const { v4: uuidv4 } = require("uuid");

async function seedDemoDataSimple() {
  console.log("🌱 Seeding demo data (simplified version)...");

  const now = new Date().toISOString();
  const hashedPassword = await bcrypt.hash("Demo123!@#", 12);

  // Demo clinic ID
  const demoClinicId = uuidv4();

  // Demo users without encryption to avoid potential issues
  const users = [
    {
      userId: uuidv4(),
      email: "admin@clinic.com",
      password: hashedPassword,
      firstName: "Super",
      lastName: "Admin",
      role: "super_admin",
      clinicId: null,
      status: "active",
      createdAt: now,
      updatedAt: now,
      lastActivity: now,
      mfaEnabled: false,
      loginAttempts: 0,
      lockedUntil: null,
      gdprConsent: true,
      gdprConsentDate: now,
      dataRetentionDate: new Date(
        Date.now() + 7 * 365 * 24 * 60 * 60 * 1000
      ).toISOString(),
      passwordChangedAt: now,
      sessionToken: null,
      refreshToken: null,
    },
    {
      userId: uuidv4(),
      email: "clinic@example.com",
      password: hashedPassword,
      firstName: "John",
      lastName: "Administrator",
      role: "clinic_admin",
      clinicId: demoClinicId,
      status: "active",
      createdAt: now,
      updatedAt: now,
      lastActivity: now,
      mfaEnabled: false,
      loginAttempts: 0,
      lockedUntil: null,
      gdprConsent: true,
      gdprConsentDate: now,
      dataRetentionDate: new Date(
        Date.now() + 7 * 365 * 24 * 60 * 60 * 1000
      ).toISOString(),
      passwordChangedAt: now,
      sessionToken: null,
      refreshToken: null,
    },
    {
      userId: uuidv4(),
      email: "staff@example.com",
      password: hashedPassword,
      firstName: "Dr. Sarah",
      lastName: "Johnson",
      role: "staff",
      clinicId: demoClinicId,
      status: "active",
      createdAt: now,
      updatedAt: now,
      lastActivity: now,
      mfaEnabled: false,
      loginAttempts: 0,
      lockedUntil: null,
      gdprConsent: true,
      gdprConsentDate: now,
      dataRetentionDate: new Date(
        Date.now() + 7 * 365 * 24 * 60 * 60 * 1000
      ).toISOString(),
      passwordChangedAt: now,
      sessionToken: null,
      refreshToken: null,
    },
    {
      userId: uuidv4(),
      email: "patient@example.com",
      password: hashedPassword,
      firstName: "Jane",
      lastName: "Smith",
      role: "patient",
      clinicId: demoClinicId,
      status: "active",
      createdAt: now,
      updatedAt: now,
      lastActivity: now,
      mfaEnabled: false,
      loginAttempts: 0,
      lockedUntil: null,
      gdprConsent: true,
      gdprConsentDate: now,
      dataRetentionDate: new Date(
        Date.now() + 7 * 365 * 24 * 60 * 60 * 1000
      ).toISOString(),
      passwordChangedAt: now,
      sessionToken: null,
      refreshToken: null,
    },
  ];

  try {
    console.log("📝 Checking if users already exist...");

    // Check if users already exist and delete them first
    for (const user of users) {
      try {
        // Check if user exists
        const existingParams = {
          TableName: "clinic_users",
          IndexName: "email-index",
          KeyConditionExpression: "email = :email",
          ExpressionAttributeValues: {
            ":email": user.email,
          },
        };

        const existingResult = await docClient.send(new QueryCommand(existingParams);

        if (existingResult.Items.length > 0) {
          console.log(`🔄 User ${user.email} already exists, updating...`);
          // Delete existing user
          const deleteParams = {
            TableName: "clinic_users",
            Key: { userId: existingResult.Items[0].userId },
          };
          await docClient.send(new DeleteCommand(deleteParams);
        }

        // Insert new user
        const params = {
          TableName: "clinic_users",
          Item: user,
        };
        await docClient.send(new PutCommand(params));
        console.log(`✅ Created/Updated ${user.role}: ${user.email}`);
      } catch (userError) {
        console.error(
          `❌ Error processing user ${user.email}:`,
          userError.message
        );
      }
    }

    console.log("\n🎉 Demo data seeded successfully!");
    console.log("\n📋 Demo Login Credentials:");
    console.log("┌─────────────┬─────────────────────┬─────────────┐");
    console.log("│ Role        │ Email               │ Password    │");
    console.log("├─────────────┼─────────────────────┼─────────────┤");
    console.log("│ Super Admin │ admin@clinic.com    │ Demo123!@#  │");
    console.log("│ Clinic Admin│ clinic@example.com  │ Demo123!@#  │");
    console.log("│ Staff       │ staff@example.com   │ Demo123!@#  │");
    console.log("│ Patient     │ patient@example.com │ Demo123!@#  │");
    console.log("└─────────────┴─────────────────────┴─────────────┘");
    console.log("\n🌐 Frontend: http://localhost:3000");
    console.log("🔗 Backend API: http://localhost:4379");
  } catch (error) {
    console.error("❌ Error seeding data:", error);
    console.error("Stack trace:", error.stack);
    process.exit(1);
  }

  process.exit(0);
}

seedDemoDataSimple();
