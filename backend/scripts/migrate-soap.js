#!/usr/bin/env node

/**
 * Simple script to run SOAP database migration
 * Usage: node scripts/migrate-soap.js
 */

console.log('🔧 SOAP Database Migration Tool');
console.log('=====================================\n');

const { runMigration } = require('./createSOAPTables');

runMigration();