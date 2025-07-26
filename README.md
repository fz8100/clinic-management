# Clinic Management System

A comprehensive, secure healthcare practice management system built with modern technologies and full HIPAA/PHI/GDPR compliance.

## 🚨 CORS Issues Fixed!
✅ **Complete CORS configuration implemented** - No more cross-origin errors!  
📖 **See [CORS_CONFIGURATION.md](./CORS_CONFIGURATION.md)** for full documentation  
🚀 **Quick test**: Run `test-cors-fix.bat` to verify the fix

## 🏥 Overview

This clinic management system helps small practices manage inventory, staff assignments, patient records, appointments, and financial operations with enterprise-level security and compliance features.

## 🚀 Features

### Role-Based Access Control

- **Super Admin**: Complete system access across all clinics
- **Clinic Admin**: Full clinic management with staff oversight
- **Staff**: Patient care, appointments, and availability management
- **Patient**: Personal dashboard, appointment booking, and health records

### Core Functionality

#### For Administrators

- 📊 Comprehensive dashboards with analytics
- 👥 Staff management and role assignment
- 🏥 Multi-clinic support (Super Admin)
- 💰 Financial management (invoices, payments, expenses)
- 📦 Inventory tracking and management
- 📞 Communication tools
- ⚙️ System settings and configuration

#### For Staff

- 📅 Availability management
- 👤 Patient care and records access
- 📋 Appointment scheduling
- ⚙️ Personal settings

#### For Patients

- 📅 Appointment booking and management
- 🏥 Personal health dashboard
- ⚙️ Account settings and preferences

## 🛡️ Security & Compliance

### HIPAA Compliance

- ✅ End-to-end encryption for PHI (Protected Health Information)
- ✅ Comprehensive audit logging
- ✅ Role-based access controls
- ✅ Session timeout management
- ✅ Secure password requirements
- ✅ Data integrity verification

### GDPR Compliance

- ✅ Explicit consent management
- ✅ Data portability
- ✅ Right to erasure (data deletion)
- ✅ Privacy by design
- ✅ Data retention policies

### Security Features

- 🔐 JWT-based authentication
- 🔄 Automatic token refresh
- 🚫 Rate limiting and DDoS protection
- 🛡️ XSS and CSRF protection
- 📝 Comprehensive security headers
- 🔍 Real-time security monitoring

## 🏗️ Technical Architecture

### Backend Stack

- **Runtime**: Node.js with Express.js
- **Database**: Amazon DynamoDB
- **Authentication**: JWT with bcrypt
- **Security**: Helmet, Enhanced CORS Configuration, Rate limiting
- **Validation**: Joi and express-validator
- **File Upload**: Multer with security validation

### Frontend Stack

- **Framework**: Next.js 14 with App Router
- **UI Library**: React 18 with TypeScript
- **State Management**: Redux Toolkit + RTK Query
- **UI Components**: Shadcn/ui + Radix UI
- **Styling**: Tailwind CSS with custom healthcare theme
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts for analytics

### Infrastructure

- **Cloud Provider**: AWS
- **Database**: DynamoDB with GSI optimization
- **Security**: WAF, CloudFront, SSL/TLS
- **Monitoring**: CloudWatch integration
- **Backup**: Automated daily backups

## 📋 Prerequisites

- Node.js 18+ and npm
- AWS Account with DynamoDB access
- Git for version control

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd clinic-management
```

### 2. Backend Setup

```bash
cd backend
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your AWS credentials and settings

# Create DynamoDB tables
npm run create-tables

# Start development server
npm run dev
```

### 3. Frontend Setup

```bash
cd ../frontend
npm install

# Start development server
npm run dev
```

### 4. Environment Configuration

#### Backend (.env)

```env
NODE_ENV=development
PORT=4379
JWT_SECRET=your_secure_jwt_secret_key_here
JWT_EXPIRES_IN=1h

# AWS Configuration
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1

# Security
ENCRYPTION_KEY=your_32_character_encryption_key_here
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

#### Frontend (next.config.js)

```javascript
env: {
  API_BASE_URL: 'http://localhost:4379/api',
  NEXT_PUBLIC_APP_NAME: 'Clinic Management System',
}
```

## 📊 Database Schema

### Core Tables

- **clinic_users**: User accounts with role-based access
- **clinic_patients**: Patient records with encrypted PHI
- **clinic_appointments**: Appointment scheduling and management
- **clinic_inventory**: Product and supply tracking
- **clinic_invoices**: Billing and payment processing
- **clinic_payments**: Payment transaction records
- **clinic_expenses**: Expense tracking and reporting
- **clinic_audit_logs**: Comprehensive activity logging

### Indexes

- Email-based user lookup
- Role-based user queries
- Clinic-specific data access
- Date-range appointment queries
- Audit log analysis

## 🔧 Development

### Running Tests

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

### Code Quality

```bash
# Linting
npm run lint

# Type checking
npm run type-check
```

### Database Management

```bash
# Create all tables
npm run create-tables

# Reset development data
npm run reset-dev-data

# Backup production data
npm run backup-data
```

## 📱 API Documentation

### Authentication Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Token refresh
- `GET /api/auth/profile` - Get user profile

### User Management

- `GET /api/users` - List users (Admin)
- `GET /api/users/:id` - Get user details
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Deactivate user

### Appointments

- `GET /api/appointments` - List appointments
- `POST /api/appointments` - Create appointment
- `PUT /api/appointments/:id` - Update appointment
- `DELETE /api/appointments/:id` - Cancel appointment

## 🚀 Deployment

### Production Checklist

- [ ] Update security headers and CSP policies
- [ ] Configure SSL/TLS certificates
- [ ] Set up monitoring and alerting
- [ ] Configure automated backups
- [x] ✅ CORS Configuration Implemented - See CORS_CONFIGURATION.md
- [ ] Enable DynamoDB encryption at rest
- [ ] Set up WAF rules and rate limiting
- [ ] Configure log aggregation and analysis

### Environment Variables

Ensure all production environment variables are properly configured:

- Database connection strings
- JWT secrets (use strong, unique keys)
- Encryption keys for PHI data
- AWS credentials with minimal required permissions
- ✅ CORS origins configured with environment variables (see CORS_CONFIGURATION.md)

## 🔍 Monitoring & Analytics

### Audit Logging

- All user actions are logged with HIPAA compliance
- Failed login attempts and security events
- Data access patterns and unusual activities
- Automatic alerting for high-risk activities

### Performance Monitoring

- API response times and error rates
- Database query performance
- User session analytics
- System resource utilization

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Maintain HIPAA compliance in all features
- Add comprehensive tests for new functionality
- Update documentation for API changes
- Follow security-first development principles

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Security Notice

This system handles Protected Health Information (PHI). Ensure proper security measures:

- Regular security audits and penetration testing
- Keep all dependencies updated
- Use secure hosting with proper access controls
- Implement proper backup and disaster recovery
- Train all users on HIPAA compliance requirements

## 📞 Support

For technical support or questions:

- Create an issue in this repository
- Contact the development team
- Review the documentation and FAQ

## 🎯 Roadmap

### Version 2.0 Features

- [ ] Mobile application (React Native)
- [ ] Telemedicine integration
- [ ] Advanced analytics and reporting
- [ ] Integration with EHR systems
- [ ] Multi-language support
- [ ] Advanced appointment scheduling with AI
- [ ] Real-time notifications and messaging

---

**Note**: This system is designed for healthcare environments and includes comprehensive security features. Always ensure compliance with local healthcare regulations and consult with legal and compliance teams before deployment.
