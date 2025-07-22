const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { dynamodb, createTables } = require('./config/database');

async function updateTables() {
  try {
    console.log('Checking existing clinic_users table...');
    const describeResult = await dynamodb.describeTable({TableName: 'clinic_users'});
    console.log('Existing GSI indexes:', describeResult.Table.GlobalSecondaryIndexes?.map(gsi => gsi.IndexName));
    
    const hasClinicUsersIndex = describeResult.Table.GlobalSecondaryIndexes?.some(gsi => gsi.IndexName === 'clinic-users-index');
    
    if (!hasClinicUsersIndex) {
      console.log('clinic-users-index does not exist, need to create it...');
      console.log('WARNING: This will require recreating the table with new GSI');
      console.log('In production, you would use UpdateTable API to add GSI');
    } else {
      console.log('clinic-users-index already exists - good to go!');
    }

    console.log('\nAttempting to create/update all tables...');
    await createTables();
    console.log('Table creation/update completed');
    
  } catch (error) {
    console.error('Error checking tables:', error.message);
    if (error.code === 'ResourceNotFoundException') {
      console.log('Tables do not exist, creating them...');
      await createTables();
    } else {
      console.error('Full error:', error);
    }
  }
}

updateTables().then(() => {
  console.log('Update process completed');
  process.exit(0);
}).catch(err => {
  console.error('Update process failed:', err);
  process.exit(1);
});