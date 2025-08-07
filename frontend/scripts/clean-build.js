#!/usr/bin/env node

/**
 * Clean build script to resolve vendor chunk and cache issues
 * Usage: npm run clean-build
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🧹 Cleaning Next.js build artifacts...');

const pathsToClean = [
  '.next',
  'node_modules/.cache',
  '.swc'
];

pathsToClean.forEach(dirPath => {
  const fullPath = path.join(process.cwd(), dirPath);
  if (fs.existsSync(fullPath)) {
    try {
      fs.rmSync(fullPath, { recursive: true, force: true });
      console.log(`✅ Cleaned: ${dirPath}`);
    } catch (error) {
      console.warn(`⚠️  Could not clean ${dirPath}:`, error.message);
    }
  } else {
    console.log(`ℹ️  Not found: ${dirPath}`);
  }
});

console.log('🔄 Rebuilding project...');

try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('✅ Build completed successfully!');
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}