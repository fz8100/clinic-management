const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const appointmentRoutes = require("./routes/appointments");
const staffAvailabilityRoutes = require("./routes/staffAvailability");
const patientRoutes = require("./routes/patients");
const patientMedicalRecordsRoutes = require("./routes/patientMedicalRecords");
const staffRoutes = require("./routes/staff");
const inventoryRoutes = require("./routes/inventory");
const invoiceRoutes = require("./routes/invoices");
const paymentRoutes = require("./routes/payments");
const expenseRoutes = require("./routes/expenses");
const communicationRoutes = require("./routes/communications");
const alertRoutes = require("./routes/alerts");

// New patient-related routes
const treatmentNotesRoutes = require("./routes/treatmentNotes");
const patientFilesRoutes = require("./routes/patientFiles");
const casesRoutes = require("./routes/cases");
const recallsRoutes = require("./routes/recalls");

// Settings routes
const clinicConfigurationRoutes = require("./routes/clinicConfiguration");

// SOAP system routes
const soapTemplatesRoutes = require("./routes/soapTemplates");
const soapNotesRoutes = require("./routes/soapNotes");

// Image upload routes
const staffImagesRoutes = require("./routes/staffImages");
const inventoryImagesRoutes = require("./routes/inventoryImages");
const patientImagesRoutes = require("./routes/patientImages");

const { auditLogger } = require("./middleware/auditLog");
const { errorHandler } = require("./middleware/errorHandler");
const { ensureCorsHeaders, corsDebugger, handlePreflight } = require("./middleware/corsHelper");
const { corsSecurityMiddleware } = require("./middleware/corsSecurityValidator");

const app = express();

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy:
      process.env.NODE_ENV === "production"
        ? {
            directives: {
              defaultSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'"],
              scriptSrc: ["'self'"],
              imgSrc: ["'self'", "data:", "https:"],
              connectSrc: [
                "'self'",
                "http://localhost:3000",
                "http://localhost:4379",
              ],
            },
          }
        : false, // Disable CSP in development
  })
);

// Rate limiting for HIPAA compliance
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 500,
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    // Ensure CORS headers are added even on rate limit
    ensureCorsHeaders(req, res);
    res.status(429).json({ error: "Too many requests from this IP, please try again later." });
  }
});
app.use(limiter);

// Enhanced CORS configuration
const getCorsOrigins = () => {
  if (process.env.NODE_ENV === "production") {
    // Production: Use environment variable or fallback
    const prodOrigins = process.env.ALLOWED_ORIGINS || process.env.FRONTEND_URL || 'https://your-clinic-domain.com';
    return prodOrigins.split(',').map(origin => origin.trim());
  } else {
    // Development: Include all possible local variants
    const devOrigins = [
      'http://localhost:3000',
      'https://localhost:3000',
      'http://127.0.0.1:3000',
      'https://127.0.0.1:3000',
      'http://localhost:3001', // In case frontend runs on different port
      'https://localhost:3001'
    ];
    
    // Add custom dev URLs from environment
    if (process.env.DEV_FRONTEND_URL) {
      devOrigins.push(...process.env.DEV_FRONTEND_URL.split(',').map(url => url.trim()));
    }
    
    return devOrigins;
  }
};

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = getCorsOrigins();
      
      // Allow requests with no origin (like mobile apps or curl requests) in development
      if (!origin && process.env.NODE_ENV === 'development') {
        return callback(null, true);
      }
      
      // Check if origin is allowed
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        // Log rejected origins for debugging
        console.warn(`CORS: Rejected origin ${origin}. Allowed origins:`, allowedOrigins);
        callback(new Error('Not allowed by CORS policy'), false);
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"],
    allowedHeaders: [
      "Origin",
      "X-Requested-With",
      "Content-Type",
      "Accept",
      "Authorization",
      "Cache-Control",
      "X-CSRF-Token",
      "X-Requested-With",
      "If-Modified-Since"
    ],
    exposedHeaders: ["Authorization", "X-Total-Count", "X-RateLimit-Remaining"],
    optionsSuccessStatus: 200,
    preflightContinue: false,
    maxAge: 86400 // Cache preflight for 24 hours
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// CORS security validation (always active)
app.use(corsSecurityMiddleware);

// CORS debugging middleware (development only)
app.use(corsDebugger);

// Audit logging middleware
app.use(auditLogger);

// Handle all preflight requests explicitly with enhanced handler
app.options('*', handlePreflight);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    service: "Clinic Management API",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/staff-availability", staffAvailabilityRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/patient-medical-records", patientMedicalRecordsRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/communications", communicationRoutes);
app.use("/api/alerts", alertRoutes);

// New patient-related routes
app.use("/api/treatment-notes", treatmentNotesRoutes);
app.use("/api/patient-files", patientFilesRoutes);
app.use("/api/cases", casesRoutes);
app.use("/api/recalls", recallsRoutes);

// SOAP system routes
app.use("/api/soap-templates", soapTemplatesRoutes);
app.use("/api/soap-notes", soapNotesRoutes);

// Settings routes
app.use("/api/clinic-configuration", clinicConfigurationRoutes);

// Production-only system - no development routes

// Image upload routes
app.use("/api/staff-images", staffImagesRoutes);
app.use("/api/inventory-images", inventoryImagesRoutes);
app.use("/api/patient-images", patientImagesRoutes);

// Error handling middleware
app.use(errorHandler);

// 404 handler with CORS headers
app.use("*", (req, res) => {
  // Ensure CORS headers on 404 responses
  ensureCorsHeaders(req, res);
  res.status(404).json({ error: "Route not found" });
});

const PORT = process.env.PORT || 4379;

// Handle uncaught exceptions and unhandled promise rejections
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  // Log the error but don't exit the process in production
  if (process.env.NODE_ENV !== "production") {
    process.exit(1);
  }
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Promise Rejection at:", promise, "reason:", reason);
  // Log the error but don't exit the process
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  
  // Log CORS configuration for debugging
  const getCorsOrigins = () => {
    if (process.env.NODE_ENV === "production") {
      const prodOrigins = process.env.ALLOWED_ORIGINS || process.env.FRONTEND_URL || 'https://your-clinic-domain.com';
      return prodOrigins.split(',').map(origin => origin.trim());
    } else {
      const devOrigins = [
        'http://localhost:3000',
        'https://localhost:3000',
        'http://127.0.0.1:3000',
        'https://127.0.0.1:3000',
        'http://localhost:3001',
        'https://localhost:3001'
      ];
      
      if (process.env.DEV_FRONTEND_URL) {
        devOrigins.push(...process.env.DEV_FRONTEND_URL.split(',').map(url => url.trim()));
      }
      
      return devOrigins;
    }
  };
  
  console.log(`🌐 CORS Allowed Origins:`, getCorsOrigins());
  console.log(`🔗 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  
  if (process.env.NODE_ENV === 'development') {
    console.log(`\n🛠️  Development Mode Active:`);
    console.log(`   • CORS debugging enabled`);
    console.log(`   • Additional localhost variants allowed`);
    console.log(`   • Check console for CORS request logs`);
  }
  
  console.log(`\n📋 Server ready at: http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
});
