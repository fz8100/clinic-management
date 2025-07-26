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

// Image upload routes
const staffImagesRoutes = require("./routes/staffImages");
const inventoryImagesRoutes = require("./routes/inventoryImages");

const { auditLogger } = require("./middleware/auditLog");
const { errorHandler } = require("./middleware/errorHandler");
const { ensureCorsHeaders } = require("./middleware/corsHelper");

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

// CORS configuration
app.use(
  cors({
    origin:
      process.env.NODE_ENV === "production"
        ? ["https://your-clinic-domain.com"]
        : ["http://localhost:3000", "https://localhost:3000"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: [
      "Origin",
      "X-Requested-With",
      "Content-Type",
      "Accept",
      "Authorization",
      "Cache-Control",
    ],
    exposedHeaders: ["Authorization"],
    optionsSuccessStatus: 200,
    preflightContinue: false,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Audit logging middleware
app.use(auditLogger);

// Handle all preflight requests explicitly
app.options('*', (req, res) => {
  ensureCorsHeaders(req, res);
  res.status(200).end();
});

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

// Image upload routes
app.use("/api/staff-images", staffImagesRoutes);
app.use("/api/inventory-images", inventoryImagesRoutes);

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
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});
