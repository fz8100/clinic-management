#!/usr/bin/env node

/**
 * CORS Testing Script
 * 
 * This script tests the CORS configuration by making requests from various origins
 * to ensure the CORS policy is working correctly.
 */

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bright: '\x1b[1m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  header: (msg) => console.log(`\n${colors.bright}${colors.blue}=== ${msg} ===${colors.reset}`)
};

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:4379';

const testOrigins = [
  'http://localhost:3000',
  'https://localhost:3000',
  'http://127.0.0.1:3000',
  'https://127.0.0.1:3000',
  'http://example.com', // Should be rejected
  'https://malicious-site.com', // Should be rejected
  null // No origin header
];

const testEndpoints = [
  '/health',
  '/api/auth/me',
  '/api/patients',
  '/api/appointments'
];

async function testCorsForOrigin(origin, endpoint) {
  try {
    const headers = {
      'Content-Type': 'application/json'
    };
    
    if (origin) {
      headers['Origin'] = origin;
    }

    // Test preflight request (OPTIONS)
    const preflightResponse = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'OPTIONS',
      headers
    });

    const preflightHeaders = preflightResponse.headers;
    const allowOrigin = preflightHeaders.get('access-control-allow-origin');
    const allowMethods = preflightHeaders.get('access-control-allow-methods');
    const allowHeaders = preflightHeaders.get('access-control-allow-headers');

    // Test actual request (GET)
    const actualResponse = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers
    });

    const actualHeaders = actualResponse.headers;
    const actualAllowOrigin = actualHeaders.get('access-control-allow-origin');

    return {
      origin: origin || 'no-origin',
      endpoint,
      preflight: {
        status: preflightResponse.status,
        allowOrigin,
        allowMethods,
        allowHeaders
      },
      actual: {
        status: actualResponse.status,
        allowOrigin: actualAllowOrigin
      }
    };

  } catch (error) {
    return {
      origin: origin || 'no-origin',
      endpoint,
      error: error.message
    };
  }
}

async function runCorsTests() {
  log.header('CORS Configuration Test Suite');
  
  console.log(`Testing API at: ${API_BASE_URL}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}\n`);

  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;

  for (const origin of testOrigins) {
    log.header(`Testing Origin: ${origin || 'no-origin'}`);
    
    for (const endpoint of testEndpoints) {
      totalTests++;
      
      const result = await testCorsForOrigin(origin, endpoint);
      
      if (result.error) {
        log.error(`${endpoint}: ${result.error}`);
        failedTests++;
        continue;
      }

      // Determine if this origin should be allowed
      const shouldBeAllowed = !origin || 
        origin.includes('localhost') || 
        origin.includes('127.0.0.1') ||
        (process.env.NODE_ENV === 'production' && 
         (process.env.ALLOWED_ORIGINS || '').includes(origin));

      const isAllowed = result.preflight.allowOrigin === origin || 
                       result.actual.allowOrigin === origin;

      if (shouldBeAllowed && isAllowed) {
        log.success(`${endpoint}: CORS headers correctly set`);
        passedTests++;
      } else if (!shouldBeAllowed && !isAllowed) {
        log.success(`${endpoint}: Origin correctly rejected`);
        passedTests++;
      } else {
        log.error(`${endpoint}: CORS policy mismatch`);
        console.log(`  Expected: ${shouldBeAllowed ? 'ALLOWED' : 'REJECTED'}`);
        console.log(`  Actual: ${isAllowed ? 'ALLOWED' : 'REJECTED'}`);
        console.log(`  Preflight Allow-Origin: ${result.preflight.allowOrigin}`);
        console.log(`  Actual Allow-Origin: ${result.actual.allowOrigin}`);
        failedTests++;
      }
    }
  }

  log.header('Test Results');
  console.log(`Total tests: ${totalTests}`);
  console.log(`Passed: ${colors.green}${passedTests}${colors.reset}`);
  console.log(`Failed: ${colors.red}${failedTests}${colors.reset}`);
  
  if (failedTests === 0) {
    log.success('All CORS tests passed! 🎉');
    process.exit(0);
  } else {
    log.error(`${failedTests} tests failed. Please check CORS configuration.`);
    process.exit(1);
  }
}

// Additional test for specific CORS vulnerability patterns
async function testCorsVulnerabilities() {
  log.header('CORS Security Vulnerability Tests');
  
  const maliciousOrigins = [
    'http://localhost:3000.evil.com',
    'https://subdomain.localhost:3000',
    'null',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>'
  ];

  for (const origin of maliciousOrigins) {
    const result = await testCorsForOrigin(origin, '/health');
    const isAllowed = result.preflight?.allowOrigin === origin;
    
    if (isAllowed) {
      log.error(`Security risk: Malicious origin allowed: ${origin}`);
    } else {
      log.success(`Security check passed: Malicious origin rejected: ${origin}`);
    }
  }
}

// Run tests
(async () => {
  try {
    await runCorsTests();
    await testCorsVulnerabilities();
  } catch (error) {
    log.error(`Test suite failed: ${error.message}`);
    process.exit(1);
  }
})();