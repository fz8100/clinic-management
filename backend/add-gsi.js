const AWS = require('aws-sdk');
require('dotenv').config();

// Configure AWS SDK
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

const dynamodb = new AWS.DynamoDB();

async function addClinicUsersIndex() {
  try {
    console.log('Checking current table structure...');
    
    // First, describe the current table
    const describeResult = await dynamodb.describeTable({
      TableName: 'clinic_users'
    }).promise();
    
    console.log('Current GSI indexes:');
    const existingIndexes = describeResult.Table.GlobalSecondaryIndexes || [];
    existingIndexes.forEach(gsi => {
      console.log(`- ${gsi.IndexName}`);
    });
    
    // Check if clinic-users-index already exists
    const hasClinicUsersIndex = existingIndexes.some(gsi => gsi.IndexName === 'clinic-users-index');
    
    if (hasClinicUsersIndex) {
      console.log('✅ clinic-users-index already exists!');
      return;
    }
    
    console.log('❌ clinic-users-index missing. Adding it...');
    
    // Check if clinicId attribute is defined
    const attributes = describeResult.Table.AttributeDefinitions;
    const hasClinicIdAttr = attributes.some(attr => attr.AttributeName === 'clinicId');
    
    if (!hasClinicIdAttr) {
      console.log('Adding clinicId attribute definition...');
    }
    
    // Add the GSI using UpdateTable
    const updateParams = {
      TableName: 'clinic_users',
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [
        ...attributes,
        ...(hasClinicIdAttr ? [] : [{ AttributeName: 'clinicId', AttributeType: 'S' }])
      ],
      GlobalSecondaryIndexUpdates: [
        {
          Create: {
            IndexName: 'clinic-users-index',
            KeySchema: [
              {
                AttributeName: 'clinicId',
                KeyType: 'HASH'
              }
            ],
            Projection: {
              ProjectionType: 'ALL'
            }
          }
        }
      ]
    };
    
    console.log('Updating table with new GSI...');
    const result = await dynamodb.updateTable(updateParams).promise();
    
    console.log('✅ Update initiated successfully!');
    console.log('GSI Status:', result.TableDescription.GlobalSecondaryIndexes?.find(gsi => gsi.IndexName === 'clinic-users-index')?.IndexStatus);
    
    console.log('⏳ Waiting for GSI to become ACTIVE...');
    
    // Wait for the GSI to become active
    let isActive = false;
    let attempts = 0;
    const maxAttempts = 30; // 5 minutes max
    
    while (!isActive && attempts < maxAttempts) {
      attempts++;
      console.log(`Checking status (attempt ${attempts}/${maxAttempts})...`);
      
      await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10 seconds
      
      const statusResult = await dynamodb.describeTable({
        TableName: 'clinic_users'
      }).promise();
      
      const gsiStatus = statusResult.Table.GlobalSecondaryIndexes?.find(gsi => gsi.IndexName === 'clinic-users-index')?.IndexStatus;
      console.log(`GSI Status: ${gsiStatus}`);
      
      if (gsiStatus === 'ACTIVE') {
        isActive = true;
        console.log('🎉 clinic-users-index is now ACTIVE!');
      } else if (gsiStatus === 'CREATING') {
        console.log('Still creating... waiting...');
      } else {
        console.log('Status:', gsiStatus);
      }
    }
    
    if (!isActive) {
      console.log('⚠️ GSI creation timed out, but it may still be in progress. Check AWS console.');
    }
    
  } catch (error) {
    console.error('❌ Error adding GSI:', error);
    
    if (error.code === 'ResourceInUseException') {
      console.log('Table is currently being updated. Please wait and try again.');
    } else if (error.code === 'LimitExceededException') {
      console.log('Rate limit exceeded. Please wait and try again.');
    } else if (error.code === 'ResourceNotFoundException') {
      console.log('Table clinic_users does not exist. Please create it first.');
    } else {
      console.log('Full error:', JSON.stringify(error, null, 2));
    }
  }
}

addClinicUsersIndex().then(() => {
  console.log('Process completed');
  process.exit(0);
}).catch(err => {
  console.error('Process failed:', err);
  process.exit(1);
});