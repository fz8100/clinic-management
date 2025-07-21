require('dotenv').config();
const { createTables } = require('../config/database');

async function initializeDatabase() {
  console.log('Initializing DynamoDB tables...');
  
  try {
    await createTables();
    console.log('✅ All tables created successfully!');
    console.log('\nYou can now start the server with: npm run dev');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    process.exit(1);
  }
  
  process.exit(0);
}

initializeDatabase();