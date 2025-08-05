require('dotenv').config();
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { CreateTableCommand, DescribeTableCommand } = require('@aws-sdk/client-dynamodb');

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

async function createUserActivityTable() {
  const params = {
    TableName: 'user_activity',
    KeySchema: [
      {
        AttributeName: 'id',
        KeyType: 'HASH' // Partition key
      }
    ],
    AttributeDefinitions: [
      {
        AttributeName: 'id',
        AttributeType: 'S'
      },
      {
        AttributeName: 'userId',
        AttributeType: 'S'
      },
      {
        AttributeName: 'timestamp',
        AttributeType: 'S'
      },
      {
        AttributeName: 'type',
        AttributeType: 'S'
      }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'userId-timestamp-index',
        KeySchema: [
          {
            AttributeName: 'userId',
            KeyType: 'HASH'
          },
          {
            AttributeName: 'timestamp',
            KeyType: 'RANGE'
          }
        ],
        Projection: {
          ProjectionType: 'ALL'
        },
        ProvisionedThroughput: {
          ReadCapacityUnits: 5,
          WriteCapacityUnits: 5
        }
      },
      {
        IndexName: 'type-timestamp-index',
        KeySchema: [
          {
            AttributeName: 'type',
            KeyType: 'HASH'
          },
          {
            AttributeName: 'timestamp',
            KeyType: 'RANGE'
          }
        ],
        Projection: {
          ProjectionType: 'ALL'
        },
        ProvisionedThroughput: {
          ReadCapacityUnits: 5,
          WriteCapacityUnits: 5
        }
      }
    ],
    BillingMode: 'PROVISIONED',
    ProvisionedThroughput: {
      ReadCapacityUnits: 5,
      WriteCapacityUnits: 5
    }
  };

  try {
    // Check if table already exists
    try {
      const describeResult = await client.send(new DescribeTableCommand({ TableName: 'user_activity' }));
      console.log('✅ user_activity table already exists');
      return;
    } catch (error) {
      if (error.name !== 'ResourceNotFoundException') {
        throw error;
      }
      // Table doesn't exist, proceed with creation
    }

    console.log('Creating user_activity table...');
    const result = await client.send(new CreateTableCommand(params));
    console.log('✅ user_activity table created successfully');
    console.log('Table ARN:', result.TableDescription.TableArn);
    
    // Wait for table to be active
    console.log('Waiting for table to become active...');
    let tableStatus = 'CREATING';
    while (tableStatus !== 'ACTIVE') {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
      const describeResult = await client.send(new DescribeTableCommand({ TableName: 'user_activity' }));
      tableStatus = describeResult.Table.TableStatus;
      console.log('Table status:', tableStatus);
    }
    
    console.log('✅ user_activity table is now active and ready to use');

  } catch (error) {
    console.error('❌ Error creating user_activity table:', error);
    throw error;
  }
}

if (require.main === module) {
  createUserActivityTable()
    .then(() => {
      console.log('User activity table setup completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Setup failed:', error);
      process.exit(1);
    });
}

module.exports = { createUserActivityTable };