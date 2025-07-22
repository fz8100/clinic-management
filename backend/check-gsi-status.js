const { DynamoDBClient, DescribeTableCommand } = require('@aws-sdk/client-dynamodb');
require('dotenv').config();

// Configure AWS SDK v3
const dynamoDBClient = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  }
});

async function checkGSIStatus() {
  try {
    const result = await dynamoDBClient.send(new DescribeTableCommand({TableName: 'clinic_users'}));
    const gsi = result.Table.GlobalSecondaryIndexes?.find(g => g.IndexName === 'clinic-users-index');
    
    console.log('=== GSI Status Check ===');
    console.log('Index Name: clinic-users-index');
    console.log('Status:', gsi?.IndexStatus || 'NOT FOUND');
    console.log('Timestamp:', new Date().toISOString());
    
    if (gsi?.IndexStatus === 'ACTIVE') {
      console.log('🎉 GSI is ACTIVE and ready to use!');
      console.log('You can now test the daily-overview API endpoint');
      return true;
    } else if (gsi?.IndexStatus === 'CREATING') {
      console.log('⏳ GSI is still being created...');
      console.log('Typical creation time: 5-10 minutes');
      return false;
    } else if (gsi?.IndexStatus === 'UPDATING') {
      console.log('🔄 GSI is being updated...');
      return false;
    } else {
      console.log('❌ GSI not found or in unknown state');
      return false;
    }
  } catch (error) {
    console.error('❌ Error checking GSI status:', error.message);
    return false;
  }
}

// Run the check
checkGSIStatus().then(isReady => {
  if (isReady) {
    console.log('\n✅ Ready to test the API!');
  } else {
    console.log('\n⏳ Please wait and run this script again in a few minutes');
  }
  process.exit(0);
}).catch(err => {
  console.error('Process failed:', err);
  process.exit(1);
});