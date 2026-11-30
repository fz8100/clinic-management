# Clinic Management System

An open-source practice management system for small clinics: patients, appointments, staff availability, SOAP notes with body-chart annotations, inventory, invoicing, payments and expenses.

Built with a Node.js/Express API on Amazon DynamoDB and a Next.js 14 frontend.

> **Disclaimer:** This project includes features intended to support HIPAA/GDPR-style requirements (audit logging, role-based access, session timeouts, PHI encryption). It has **not** been certified or audited for compliance. If you deploy it with real patient data, you are responsible for your own security review, hosting and regulatory compliance.

## Features

### Roles

- **Super Admin** – manages clinics and system-wide settings
- **Clinic Admin** – manages a clinic's staff, patients, finances and settings
- **Staff** – patient care, appointments, SOAP notes and availability
- **Patient** – personal dashboard, appointment booking and records

### Modules

- 📅 Appointments and calendar, staff availability
- 👤 Patient records, files, cases, recalls and communications
- 🩺 SOAP notes with reusable templates and interactive body-chart annotations
- 📦 Inventory tracking with alerts
- 💰 Invoices, payments and expenses
- 📊 Role-specific dashboards
- 🌐 Multi-locale UI
- 📝 Audit logging of user activity

### Security

- JWT authentication with refresh tokens, bcrypt password hashing
- Role-based access control
- Rate limiting, Helmet security headers, configurable CORS
- Input validation (Joi / express-validator on the API, Zod on the client)

## Tech Stack

| Layer    | Technology                                                                 |
| -------- | -------------------------------------------------------------------------- |
| Backend  | Node.js, Express, AWS SDK (DynamoDB, S3), Multer                           |
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Redux Toolkit + RTK Query   |
| UI       | Tailwind CSS, shadcn/ui, Radix UI, Recharts, React Hook Form + Zod         |
| Data     | Amazon DynamoDB (or DynamoDB Local for development), Amazon S3 for files   |

## Project Structure

```
clinic-management/
├── backend/     # Express API (routes, middleware, config, scripts)
└── frontend/    # Next.js application
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Either an AWS account (DynamoDB + S3) or [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html) for development

### 1. Clone

```bash
git clone https://github.com/fz8100/clinic-management.git
cd clinic-management
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env      # then edit .env with your own values
npm run setup             # creates DynamoDB tables and seeds sample data
npm run dev               # starts the API on http://localhost:4379
```

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev               # starts the app on http://localhost:3000
```

## Configuration

All configuration is done through environment variables. See [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example) for the full list.

| Variable                                       | Description                                         |
| ---------------------------------------------- | --------------------------------------------------- |
| `PORT`                                         | API port (default `4379`)                           |
| `JWT_SECRET`                                   | Secret used to sign JWTs – use a long random value  |
| `ENCRYPTION_KEY`                               | 32-character key used to encrypt PHI fields         |
| `AWS_REGION`, `AWS_S3_BUCKET`                  | AWS region and S3 bucket for file uploads           |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`   | Only needed when not using an IAM role/profile      |
| `FRONTEND_URL`, `ALLOWED_ORIGINS`              | Allowed CORS origins                                |
| `SMTP_*`, `FROM_EMAIL`                         | Outgoing email settings                             |
| `NEXT_PUBLIC_API_BASE_URL` (frontend)          | URL of the API, e.g. `http://localhost:4379/api`    |

> ⚠️ **Never commit real credentials.** `.env` files are git-ignored. Prefer IAM roles or AWS profiles over long-lived access keys, and grant only the permissions the app needs.

## Scripts

**Backend** (`backend/`)

| Command                 | Description                                  |
| ----------------------- | -------------------------------------------- |
| `npm run dev`           | Start the API with auto-reload               |
| `npm start`             | Start the API                                |
| `npm run create-tables` | Create DynamoDB tables                       |
| `npm run seed-data`     | Seed sample data                             |
| `npm run setup`         | `create-tables` + `seed-data`                |
| `npm run dynamodb-local`| Run DynamoDB Local                           |
| `npm test`              | Run backend tests                            |

**Frontend** (`frontend/`)

| Command              | Description                 |
| -------------------- | --------------------------- |
| `npm run dev`        | Start the dev server        |
| `npm run build`      | Production build            |
| `npm start`          | Serve the production build  |
| `npm run lint`       | Lint                        |
| `npm run type-check` | TypeScript type checking    |

## API Overview

All endpoints are prefixed with `/api`. Main resources:

`auth`, `users`, `staff`, `staff-availability`, `patients`, `patient-medical-records`, `treatment-notes`, `patient-files`, `cases`, `recalls`, `communications`, `appointments`, `soap-templates`, `soap-notes`, `inventory`, `invoices`, `payments`, `expenses`, `alerts`, `clinic-configuration`

See `backend/routes/` for the full set of routes and request validation.

## Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes
4. Open a pull request

Please open an issue first for larger changes. Never include real patient data or credentials in issues, commits or pull requests.

## Security

If you find a security vulnerability, please report it privately via GitHub's **Security → Report a vulnerability** on this repository rather than opening a public issue.

## License

Released under the [MIT License](LICENSE).
