# CORS Configuration Guide

## Overview

This document explains the comprehensive CORS (Cross-Origin Resource Sharing) configuration implemented for the Clinic Management System to prevent CORS errors and ensure secure cross-origin requests.

## 🚨 Previous Issues Fixed

The following CORS issues have been resolved:

1. **Hardcoded Production Domains**: Replaced hardcoded URLs with environment variables
2. **Incomplete Origin Validation**: Enhanced origin checking with flexible localhost handling
3. **Missing Environment Configuration**: Added comprehensive environment variable support
4. **Insufficient Error Handling**: Implemented detailed CORS error detection and logging
5. **Security Vulnerabilities**: Added production-ready security validations

## 🔧 Implementation Details

### Backend Configuration

#### 1. Enhanced CORS Middleware (`server.js`)

```javascript
// Dynamic origin configuration based on environment
const getCorsOrigins = () => {
  if (process.env.NODE_ENV === "production") {
    const prodOrigins = process.env.ALLOWED_ORIGINS || process.env.FRONTEND_URL || 'https://your-clinic-domain.com';
    return prodOrigins.split(',').map(origin => origin.trim());
  } else {
    // Development includes multiple localhost variants
    return [
      'http://localhost:3000',
      'https://localhost:3000',
      'http://127.0.0.1:3000',
      'https://127.0.0.1:3000',
      'http://localhost:3001',
      'https://localhost:3001'
    ];
  }
};
```

#### 2. CORS Helper Functions (`middleware/corsHelper.js`)

- **Enhanced Origin Validation**: Flexible checking for development vs production
- **Security Headers**: Comprehensive CORS headers with proper credentials support
- **Debug Logging**: Development-only logging for troubleshooting
- **Preflight Handling**: Improved OPTIONS request handling

#### 3. Production Security (`middleware/corsSecurityValidator.js`)

- **Origin Security Validation**: HTTPS enforcement, IP blocking, domain validation
- **Rate Limiting**: Prevents CORS preflight abuse
- **Suspicious Activity Detection**: Monitors for potential attacks
- **Security Violation Logging**: Detailed security event logging

### Frontend Configuration

#### 1. Enhanced Error Handling (`store/middleware/errorMiddleware.ts`)

- **CORS Error Detection**: Identifies and handles CORS-specific errors
- **Detailed Logging**: Comprehensive error information for debugging
- **User-Friendly Messages**: Clear error messages for different scenarios
- **Troubleshooting Guidance**: Built-in debugging hints

#### 2. Base Query Configuration

- **Dynamic API URLs**: Environment-based API endpoint configuration
- **Credential Handling**: Proper cookie and authorization header support
- **Error Recovery**: Automatic retry and fallback mechanisms

## 🌍 Environment Variables

### Required Environment Variables

Create a `.env` file in the backend directory:

```bash
# Environment Configuration
NODE_ENV=development  # or 'production'
PORT=4379

# CORS Configuration - CRITICAL FOR FIXING CORS ERRORS
FRONTEND_URL=http://localhost:3000  # Primary frontend URL
ALLOWED_ORIGINS=http://localhost:3000,https://localhost:3000  # Comma-separated list

# Production Configuration
# FRONTEND_URL=https://your-clinic-domain.com
# ALLOWED_ORIGINS=https://your-clinic-domain.com,https://app.clinic-domain.com

# Development Only - Additional Testing URLs
DEV_FRONTEND_URL=http://localhost:3000,https://localhost:3000,http://127.0.0.1:3000

# Other required variables...
JWT_SECRET=your-jwt-secret
AWS_ACCESS_KEY_ID=your-aws-key
# ... etc
```

### Environment-Specific Configurations

#### Development Environment
- Allows multiple localhost variants (127.0.0.1, localhost)
- Supports both HTTP and HTTPS
- Includes CORS debugging
- Lenient origin validation

#### Production Environment
- Strict HTTPS enforcement
- Domain-based validation only
- Enhanced security checks
- Rate limiting enabled
- Comprehensive logging

## 🛠️ Setup Instructions

### 1. Backend Setup

```bash
cd backend
cp .env.example .env.development
# Edit .env.development with your configuration
npm install
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### 3. Verify Configuration

The backend will display CORS configuration on startup:

```
🚀 Server running on port 4379
📊 Environment: development
🌐 CORS Allowed Origins: ['http://localhost:3000', 'https://localhost:3000', ...]
🔗 Frontend URL: http://localhost:3000
```

## 🧪 Testing CORS Configuration

### Automated Testing

Run the CORS test suite:

```bash
cd backend
node scripts/testCors.js
```

### Manual Testing

1. **Browser Developer Tools**: Check Network tab for CORS errors
2. **Console Logging**: Development mode shows detailed CORS request logs
3. **Health Check**: Test `GET /health` endpoint from different origins

### Common Test Scenarios

- ✅ Frontend at `http://localhost:3000` → Backend at `http://localhost:4379`
- ✅ Frontend at `https://localhost:3000` → Backend at `http://localhost:4379`
- ✅ Frontend at `http://127.0.0.1:3000` → Backend at `http://localhost:4379`
- ❌ Frontend at `http://example.com` → Backend at `http://localhost:4379` (should be blocked)

## 🚨 Troubleshooting

### Common CORS Errors and Solutions

#### 1. "Access to fetch at '...' has been blocked by CORS policy"

**Cause**: Origin not in allowed list or server not running

**Solutions**:
- Verify backend server is running on port 4379
- Check `ALLOWED_ORIGINS` environment variable
- Ensure frontend URL matches exactly (including protocol and port)

#### 2. "Request header field authorization is not allowed"

**Cause**: Missing authorization header in CORS configuration

**Solution**: Already fixed - authorization header is in `allowedHeaders` list

#### 3. "Credentials mode is 'include' but the CORS response lacks credentials"

**Cause**: Missing `Access-Control-Allow-Credentials: true`

**Solution**: Already fixed - credentials are enabled in CORS configuration

#### 4. Preflight request failing

**Cause**: OPTIONS requests not handled properly

**Solution**: Enhanced preflight handler implemented at `app.options('*', handlePreflight)`

### Debug Mode

Enable debug logging in development:

```bash
# Backend logs will show:
🔍 CORS Debug - GET /api/patients: { origin: 'http://localhost:3000', ... }
✈️  Preflight request from: http://localhost:3000
```

### Production Deployment Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Configure `FRONTEND_URL` with actual domain
- [ ] Set `ALLOWED_ORIGINS` with all valid domains
- [ ] Ensure HTTPS is used for all production URLs
- [ ] Test CORS from production frontend
- [ ] Monitor security logs for violations

## 🔒 Security Considerations

### Production Security Features

1. **HTTPS Enforcement**: All production origins must use HTTPS
2. **Domain Validation**: IP addresses blocked in production
3. **Rate Limiting**: Prevents CORS preflight abuse
4. **Security Headers**: Comprehensive CORS and security headers
5. **Audit Logging**: All CORS violations are logged

### Security Best Practices

- Never use `*` for `Access-Control-Allow-Origin` in production
- Always validate origins against a whitelist
- Use environment variables for domain configuration
- Monitor CORS violation logs
- Regularly update allowed origins list

## 📊 Monitoring and Maintenance

### Log Monitoring

Monitor these log patterns:

```bash
# CORS violations
🚨 Blocked insecure origin: http://malicious.com

# Rate limiting
🚨 CORS rate limit exceeded for origin

# Security violations  
🚨 Suspicious CORS request: { origin: ..., userAgent: ... }
```

### Regular Maintenance

1. **Review Allowed Origins**: Quarterly review of `ALLOWED_ORIGINS`
2. **Security Updates**: Keep CORS middleware dependencies updated
3. **Log Analysis**: Monthly review of CORS violation logs
4. **Performance Monitoring**: Monitor preflight request performance

## 🆘 Emergency Procedures

### If CORS Completely Breaks

1. **Immediate Fix** (Development Only):
   ```javascript
   // Temporary emergency CORS fix - DO NOT USE IN PRODUCTION
   app.use(cors({ origin: true, credentials: true }));
   ```

2. **Rollback Configuration**:
   ```bash
   git checkout HEAD~1 -- backend/server.js backend/middleware/corsHelper.js
   ```

3. **Health Check**:
   ```bash
   curl -H "Origin: http://localhost:3000" http://localhost:4379/health
   ```

### Support Contact

For CORS-related issues:
1. Check this documentation first
2. Review server logs for CORS debug information
3. Run the automated test suite
4. Contact system administrator with log details

---

## 📝 Changelog

### Version 2.0 (Current)
- Enhanced CORS configuration with environment variable support
- Added production security validation
- Implemented comprehensive error handling
- Added automated testing suite
- Created detailed documentation

### Version 1.0 (Previous)
- Basic CORS configuration with hardcoded origins
- Limited error handling
- No security validation
- No documentation

---

*This configuration ensures robust, secure, and maintainable CORS handling for the Clinic Management System.*