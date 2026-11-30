const {
  QueryCommand,
  PutCommand,
  GetCommand,
  UpdateCommand,
  DeleteCommand,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");
const express = require("express");
const { body, validationResult } = require("express-validator");
const { docClient } = require("../config/database");
const {
  authenticate,
  authorize,
  authorizeRoleOrPermission,
  authorizeClinicAccess,
  authorizePatientAccess,
} = require("../middleware/auth");
const { v4: uuidv4 } = require("uuid");

const router = express.Router();

// Create appointment
router.post(
  "/",
  [
    authenticate,
    authorizeRoleOrPermission(["super_admin", "clinic_admin", "patient"], ["appointments:write"]),
    body("patientId").isUUID(),
    body("staffId").isUUID(),
    body("clinicId").isUUID(),
    body("appointmentDate").isISO8601(),
    body("duration").isInt({ min: 10, max: 480 }),
    body("type").isString(), // Type validation will be done dynamically in the handler
    body("notes").optional().isLength({ max: 1000 }),
    body("firstName").optional().isString().isLength({ min: 1, max: 100 }),
    body("lastName").optional().isString().isLength({ min: 1, max: 100 }),
    body("waitlist").optional().isBoolean(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        const error = new Error("Validation failed");
        error.statusCode = 400;
        error.details = errors.array();
        return next(error);
      }

      const {
        patientId,
        staffId,
        clinicId,
        appointmentDate,
        duration,
        type,
        notes,
        firstName,
        lastName,
        waitlist = false,
      } = req.body;
      const appointmentId = uuidv4();
      const now = new Date().toISOString();

      // Patients can only book appointments for themselves
      if (req.user.role === "patient" && req.user.userId !== patientId) {
        const error = new Error(
          "Patients can only book appointments for themselves"
        );
        error.statusCode = 403;
        return next(error);
      }

      // Check clinic authorization
      if (req.user.role !== "super_admin" && req.user.clinicId !== clinicId) {
        const error = new Error("Access denied to this clinic");
        error.statusCode = 403;
        return next(error);
      }

      // Validate consultation type against clinic's configured types
      const configParams = {
        TableName: 'clinic_configuration',
        Key: { clinicId }
      };

      const configResult = await docClient.send(new GetCommand(configParams));
      
      if (configResult.Item && configResult.Item.clinicOfferings) {
        const offerings = configResult.Item.clinicOfferings;
        
        // Get all enabled consultation type IDs (default + custom)
        const enabledDefaultTypeIds = offerings.consultationTypes.enabledTypes
          .filter(consType => consType.enabled)
          .map(consType => consType.id);

        const enabledCustomTypeIds = offerings.consultationTypes.customTypes
          .filter(consType => consType.enabled)
          .map(consType => consType.id);

        const allEnabledTypeIds = [...enabledDefaultTypeIds, ...enabledCustomTypeIds];

        if (!allEnabledTypeIds.includes(type)) {
          const error = new Error('Invalid consultation type. Type must be one of the enabled consultation types for this clinic.');
          error.statusCode = 400;
          return next(error);
        }
      } else {
        // Fallback validation for clinics without configuration
        const defaultTypes = ['consultation', 'checkup', 'procedure', 'follow-up'];
        if (!defaultTypes.includes(type)) {
          const error = new Error('Invalid consultation type. Please use one of the default types.');
          error.statusCode = 400;
          return next(error);
        }
      }

      const appointment = {
        appointmentId,
        patientId,
        staffId,
        clinicId,
        appointmentDate,
        duration,
        type,
        notes: notes || "",
        firstName: firstName || "",
        lastName: lastName || "",
        status: waitlist ? "waitlist" : "scheduled",
        waitlist: waitlist || false,
        createdAt: now,
        updatedAt: now,
        createdBy: req.user.userId,
      };

      const params = {
        TableName: "clinic_appointments",
        Item: appointment,
      };

      await docClient.send(new PutCommand(params));

      res.status(201).json({
        message: "Appointment created successfully",
        appointment,
      });
    } catch (error) {
      console.error("Create appointment error:", error);
      next(error);
    }
  }
);

// Get appointments
router.get("/", authenticate, authorizeRoleOrPermission(["super_admin", "clinic_admin"], ["appointments:read"]), async (req, res, next) => {
  try {
    const {
      clinicId,
      patientId,
      staffId,
      date,
      startDate,
      endDate,
      limit = 50,
    } = req.query;
    const user = req.user;

    let params = {
      TableName: "clinic_appointments",
      Limit: parseInt(limit),
    };

    if (clinicId) {
      // Clinic-based query
      if (user.role !== "super_admin" && user.clinicId !== clinicId) {
        const error = new Error("Access denied to this clinic");
        error.statusCode = 403;
        return next(error);
      }

      params.IndexName = "clinic-appointments-index";
      params.KeyConditionExpression = "clinicId = :clinicId";
      params.ExpressionAttributeValues = { ":clinicId": clinicId };

      if (date) {
        params.KeyConditionExpression +=
          " AND begins_with(appointmentDate, :date)";
        params.ExpressionAttributeValues[":date"] = date;
      } else if (startDate && endDate) {
        params.KeyConditionExpression +=
          " AND appointmentDate BETWEEN :startDate AND :endDate";
        params.ExpressionAttributeValues[":startDate"] = startDate;
        params.ExpressionAttributeValues[":endDate"] =
          endDate + "T23:59:59.999Z";
      }
    } else if (patientId) {
      // Patient can only see their own appointments
      if (user.role === "patient" && user.userId !== patientId) {
        const error = new Error("Access denied");
        error.statusCode = 403;
        return next(error);
      }

      params.IndexName = "patient-appointments-index";
      params.KeyConditionExpression = "patientId = :patientId";
      params.ExpressionAttributeValues = { ":patientId": patientId };

      if (startDate && endDate) {
        params.KeyConditionExpression +=
          " AND appointmentDate BETWEEN :startDate AND :endDate";
        params.ExpressionAttributeValues[":startDate"] = startDate;
        params.ExpressionAttributeValues[":endDate"] =
          endDate + "T23:59:59.999Z";
      }
    } else if (staffId) {
      // Staff can see their own appointments
      if (user.role === "staff" && user.userId !== staffId) {
        const error = new Error("Access denied");
        error.statusCode = 403;
        return next(error);
      }

      params.IndexName = "staff-appointments-index";
      params.KeyConditionExpression = "staffId = :staffId";
      params.ExpressionAttributeValues = { ":staffId": staffId };

      if (startDate && endDate) {
        params.KeyConditionExpression +=
          " AND appointmentDate BETWEEN :startDate AND :endDate";
        params.ExpressionAttributeValues[":startDate"] = startDate;
        params.ExpressionAttributeValues[":endDate"] =
          endDate + "T23:59:59.999Z";
      }
    } else {
      // Default: get appointments based on user role - SECURE: Only user's own data
      if (user.role === "patient") {
        // Patients can only see their own appointments
        params.IndexName = "patient-appointments-index";
        params.KeyConditionExpression = "patientId = :patientId";
        params.ExpressionAttributeValues = { ":patientId": user.userId };
      } else if (user.role === "staff") {
        // Staff can only see their own appointments by default
        params.IndexName = "staff-appointments-index";
        params.KeyConditionExpression = "staffId = :staffId";
        params.ExpressionAttributeValues = { ":staffId": user.userId };
      } else if (user.role === "clinic_admin") {
        // SECURITY FIX: Clinic admins must explicitly specify what they want
        // No more default clinic-wide queries to prevent data leakage
        return res.status(400).json({
          error:
            "Missing required parameters. Please specify 'clinicId', 'staffId', or 'patientId' to retrieve appointment data.",
          hint: "Use specific parameters to query appointments: ?clinicId=X or ?staffId=Y or ?patientId=Z",
        });
      } else if (user.role === "super_admin") {
        // Super admins must also be explicit
        return res.status(400).json({
          error:
            "Missing required parameters. Please specify 'clinicId', 'staffId', or 'patientId' to retrieve appointment data.",
          hint: "Super admins must explicitly specify which appointments to retrieve",
        });
      } else {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      if (startDate && endDate) {
        params.KeyConditionExpression +=
          " AND appointmentDate BETWEEN :startDate AND :endDate";
        params.ExpressionAttributeValues[":startDate"] = startDate;
        params.ExpressionAttributeValues[":endDate"] =
          endDate + "T23:59:59.999Z";
      }
    }

    const result = await docClient.send(new QueryCommand(params));

    res.json({
      appointments: result.Items,
      count: result.Count,
    });
  } catch (error) {
    console.error("Get appointments error:", error);
    next(error);
  }
});

// Update appointment
router.put(
  "/:appointmentId",
  [
    authenticate,
    authorizeRoleOrPermission(["super_admin", "clinic_admin"], ["appointments:write"]),
    body("status")
      .optional()
      .isIn([
        "scheduled",
        "confirmed",
        "in-progress",
        "completed",
        "cancelled",
        "no-show",
      ]),
    body("notes").optional().isLength({ max: 1000 }),
    body("diagnosis").optional().isLength({ max: 2000 }),
    body("medications").optional().isLength({ max: 1000 }),
    body("followUpRequired").optional().isBoolean(),
    body("completedAt").optional().isISO8601(),
    body("appointmentDate").optional().isISO8601(),
    body("duration").optional().isInt({ min: 10, max: 480 }),
    body("firstName").optional().isString().isLength({ min: 1, max: 100 }),
    body("lastName").optional().isString().isLength({ min: 1, max: 100 }),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        const error = new Error("Validation failed");
        error.statusCode = 400;
        error.details = errors.array();
        return next(error);
      }

      const { appointmentId } = req.params;
      const updateData = req.body;

      // Get existing appointment
      const params = {
        TableName: "clinic_appointments",
        Key: { appointmentId },
      };

      const result = await docClient.send(new GetCommand(params));
      if (!result.Item) {
        const error = new Error("Appointment not found");
        error.statusCode = 404;
        return next(error);
      }

      const appointment = result.Item;

      // Check authorization
      if (
        req.user.role !== "super_admin" &&
        req.user.clinicId !== appointment.clinicId
      ) {
        const error = new Error("Access denied");
        error.statusCode = 403;
        return next(error);
      }

      // Build update expression
      let updateExpression = "SET updatedAt = :now, updatedBy = :updatedBy";
      let expressionAttributeValues = {
        ":now": new Date().toISOString(),
        ":updatedBy": req.user.userId,
      };

      if (updateData.status) {
        updateExpression += ", #status = :status";
        expressionAttributeValues[":status"] = updateData.status;
      }

      if (updateData.appointmentDate) {
        updateExpression += ", appointmentDate = :appointmentDate";
        expressionAttributeValues[":appointmentDate"] =
          updateData.appointmentDate;
      }

      if (updateData.notes !== undefined) {
        updateExpression += ", notes = :notes";
        expressionAttributeValues[":notes"] = updateData.notes;
      }

      if (updateData.diagnosis !== undefined) {
        updateExpression += ", diagnosis = :diagnosis";
        expressionAttributeValues[":diagnosis"] = updateData.diagnosis;
      }

      if (updateData.medications !== undefined) {
        updateExpression += ", medications = :medications";
        expressionAttributeValues[":medications"] = updateData.medications;
      }

      if (updateData.followUpRequired !== undefined) {
        updateExpression += ", followUpRequired = :followUpRequired";
        expressionAttributeValues[":followUpRequired"] =
          updateData.followUpRequired;
      }

      if (updateData.completedAt) {
        updateExpression += ", completedAt = :completedAt";
        expressionAttributeValues[":completedAt"] = updateData.completedAt;
      }
      if (updateData.firstName) {
        updateExpression += ", firstName = :firstName";
        expressionAttributeValues[":firstName"] = updateData.firstName;
      }
      if (updateData.lastName) {
        updateExpression += ", lastName = :lastName";
        expressionAttributeValues[":lastName"] = updateData.lastName;
      }

      const updateParams = {
        TableName: "clinic_appointments",
        Key: { appointmentId },
        UpdateExpression: updateExpression,
        ExpressionAttributeNames: updateData.status
          ? { "#status": "status" }
          : undefined,
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: "ALL_NEW",
      };

      const updateResult = await docClient.send(
        new UpdateCommand(updateParams)
      );

      res.json({
        message: "Appointment updated successfully",
        appointment: updateResult.Attributes,
      });
    } catch (error) {
      console.error("Update appointment error:", error);
      next(error);
    }
  }
);

module.exports = router;
