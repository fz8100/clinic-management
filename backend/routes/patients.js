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
  authorizePatientAccess,
} = require("../middleware/auth");
const { encryptPHI } = require("../utils/encryption");
const {
  generatePassword,
  generateUsername,
} = require("../utils/passwordGenerator");
const { addImageDataBatch, addImageData } = require('../utils/imageUtils');
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const router = express.Router();

// Get patients with search and pagination (with proper authorization)
router.get(
  "/",
  authenticate,
  authorizeRoleOrPermission(["super_admin", "clinic_admin"], ["patients:read", "appointments:read", "appointments:write"]),
  async (req, res, next) => {
    try {
      const { 
        clinicId, 
        search, 
        sortBy = 'status', 
        sortOrder = 'desc', 
        limit = 10, 
        page = 1 
      } = req.query;
      const user = req.user;

      // Determine which clinic to query
      const targetClinicId =
        user.role === "super_admin" ? clinicId || user.clinicId : user.clinicId;

      const params = {
        TableName: "clinic_patients",
        IndexName: "clinic-patients-index",
        KeyConditionExpression: "clinicId = :clinicId",
        ExpressionAttributeValues: {
          ":clinicId": targetClinicId,
        },
      };

      const result = await docClient.send(new QueryCommand(params));
      let patients = result.Items;

      // Decrypt sensitive data for display
      patients = patients.map((patient) => {
        if (patient.encryptedData) {
          try {
            const sensitiveData = JSON.parse(
              require("../utils/encryption").decryptPHI(patient.encryptedData)
            );
            return {
              ...patient,
              phoneNumber: sensitiveData.phoneNumber || "",
              dateOfBirth: sensitiveData.dateOfBirth || "",
              address: sensitiveData.address || "",
              emergencyContact: sensitiveData.emergencyContact || "",
              emergencyPhone: sensitiveData.emergencyPhone || "",
              medicalHistory: sensitiveData.medicalHistory || "",
              allergies: sensitiveData.allergies || "",
              encryptedData: undefined, // Remove encrypted data from response
            };
          } catch (error) {
            console.error("Error decrypting patient data:", error);
            // Return patient with default values if decryption fails
            return {
              ...patient,
              phoneNumber: "",
              dateOfBirth: "",
              address: "",
              emergencyContact: "",
              emergencyPhone: "",
              medicalHistory: "",
              allergies: "",
              encryptedData: undefined,
            };
          }
        }
        return {
          ...patient,
          bloodType: patient.bloodType || "",
          encryptedData: undefined,
        };
      });

      // Apply search filter if provided
      if (search && search.trim()) {
        const searchTerm = search.toLowerCase().trim();
        patients = patients.filter(
          (patient) =>
            patient.firstName.toLowerCase().includes(searchTerm) ||
            patient.lastName.toLowerCase().includes(searchTerm) ||
            patient.email?.toLowerCase().includes(searchTerm) ||
            patient.patientId.toLowerCase().includes(searchTerm) ||
            `${patient.firstName} ${patient.lastName}`
              .toLowerCase()
              .includes(searchTerm)
        );
      }

      // Sort patients - active first, then by creation date
      patients.sort((a, b) => {
        if (sortBy === 'status') {
          // Active patients first
          if (a.status === 'active' && b.status !== 'active') return -1;
          if (a.status !== 'active' && b.status === 'active') return 1;
          
          // If same status, sort by creation date (newest first)
          const aDate = new Date(a.createdAt);
          const bDate = new Date(b.createdAt);
          return bDate.getTime() - aDate.getTime();
        }

        // Other sorting options
        let aVal = a[sortBy];
        let bVal = b[sortBy];
        
        if (sortBy === 'firstName' || sortBy === 'lastName') {
          aVal = aVal?.toLowerCase() || '';
          bVal = bVal?.toLowerCase() || '';
        }
        
        if (sortOrder === 'desc') {
          return bVal > aVal ? 1 : -1;
        }
        return aVal > bVal ? 1 : -1;
      });

      // Calculate pagination
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const startIndex = (pageNum - 1) * limitNum;
      const endIndex = startIndex + limitNum;
      const totalItems = patients.length;
      const totalPages = Math.ceil(totalItems / limitNum);
      const paginatedPatients = patients.slice(startIndex, endIndex);

      // 🚀 NEW: Add image data to paginated patients
      const patientsWithImages = await addImageDataBatch(paginatedPatients, 3600);

      res.json({
        patients: patientsWithImages,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalItems,
          itemsPerPage: limitNum,
          hasNextPage: pageNum < totalPages,
          hasPreviousPage: pageNum > 1
        }
      });
    } catch (error) {
      console.error("Get patients error:", error);
      next(error);
    }
  }
);

// Get single patient
router.get(
  "/:patientId",
  authenticate,
  authorizeRoleOrPermission(["super_admin", "clinic_admin"], ["patients:read", "appointments:read", "appointments:write"]),
  async (req, res, next) => {
    try {
      const { patientId } = req.params;
      const user = req.user;

      const params = {
        TableName: "clinic_patients",
        Key: { patientId },
      };

      const result = await docClient.send(new GetCommand(params));

      if (!result.Item) {
        const error = new Error("Patient not found");
        error.statusCode = 404;
        return next(error);
      }

      let patient = result.Item;

      // Check clinic access for non-super admins
      if (user.role !== "super_admin" && user.clinicId !== patient.clinicId) {
        const error = new Error("Access denied");
        error.statusCode = 403;
        return next(error);
      }

      // Decrypt sensitive data for display
      if (patient.encryptedData) {
        try {
          const sensitiveData = JSON.parse(
            require("../utils/encryption").decryptPHI(patient.encryptedData)
          );
          patient = {
            ...patient,
            phoneNumber: sensitiveData.phoneNumber || "",
            dateOfBirth: sensitiveData.dateOfBirth || "",
            address: sensitiveData.address || "",
            emergencyContact: sensitiveData.emergencyContact || "",
            emergencyPhone: sensitiveData.emergencyPhone || "",
            medicalHistory: sensitiveData.medicalHistory || "",
            allergies: sensitiveData.allergies || "",
            encryptedData: undefined, // Remove encrypted data from response
          };
        } catch (error) {
          console.error("Error decrypting patient data:", error);
          // Return patient with default values if decryption fails
          patient = {
            ...patient,
            phoneNumber: "",
            dateOfBirth: "",
            address: "",
            emergencyContact: "",
            emergencyPhone: "",
            medicalHistory: "",
            allergies: "",
            encryptedData: undefined,
          };
        }
      } else {
        // Ensure bloodType has a default value
        patient = {
          ...patient,
          bloodType: patient.bloodType || "",
          encryptedData: undefined,
        };
      }

      // 🚀 NEW: Add image data to single patient
      const patientWithImage = await addImageData(patient, 3600);

      res.json({ patient: patientWithImage });
    } catch (error) {
      console.error("Get patient error:", error);
      next(error);
    }
  }
);

// Create new patient
router.post(
  "/",
  [
    authenticate,
    authorizeRoleOrPermission(["super_admin", "clinic_admin"], ["patients:write"]),
    body("firstName").notEmpty().trim().isLength({ min: 1, max: 50 }),
    body("lastName").notEmpty().trim().isLength({ min: 1, max: 50 }),
    body("email").optional().isEmail().normalizeEmail(),
    body("phoneNumber").optional().isMobilePhone(),
    body("dateOfBirth").optional().isISO8601(),
    body("gender").optional().isIn(["male", "female", "other"]),
    body("bloodType")
      .optional()
      .isIn(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
    body("address").optional().trim().isLength({ max: 200 }),
    body("emergencyContact").optional().trim().isLength({ max: 100 }),
    body("emergencyPhone").optional().isMobilePhone(),
    body("medicalHistory").optional().trim(),
    body("allergies").optional().trim(),
    body("generateCredentials").optional().isBoolean(),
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
        firstName,
        lastName,
        email,
        phoneNumber,
        dateOfBirth,
        gender,
        bloodType,
        address,
        emergencyContact,
        emergencyPhone,
        medicalHistory,
        allergies,
        generateCredentials = false,
      } = req.body;
      const user = req.user;

      // Check if email already exists (if provided)
      if (email) {
        const existingPatientParams = {
          TableName: "clinic_patients",
          IndexName: "patient-email-index",
          KeyConditionExpression: "email = :email",
          ExpressionAttributeValues: { ":email": email },
        };

        const existingPatientResult = await docClient.send(
          new QueryCommand(existingPatientParams)
        );
        if (existingPatientResult.Items.length > 0) {
          const error = new Error("Email already exists");
          error.statusCode = 400;
          return next(error);
        }
      }

      const patientId = uuidv4();
      const now = new Date().toISOString();

      // Generate credentials if requested and email is provided
      let generatedUsername, generatedPassword, hashedPassword, userAccount;
      if (generateCredentials && email) {
        generatedUsername = generateUsername(firstName, lastName);
        generatedPassword = generatePassword();
        hashedPassword = await bcrypt.hash(generatedPassword, 12);

        // Create user account for patient
        const userId = uuidv4();
        userAccount = {
          userId,
          firstName,
          lastName,
          email,
          role: "patient",
          status: "active",
          clinicId: user.clinicId,
          password: hashedPassword,
          createdAt: now,
          updatedAt: now,
          createdBy: user.userId,
        };
      }

      // Prepare encrypted sensitive data
      const sensitiveData = {
        phoneNumber: phoneNumber || "",
        dateOfBirth: dateOfBirth || "",
        address: address || "",
        emergencyContact: emergencyContact || "",
        emergencyPhone: emergencyPhone || "",
        medicalHistory: medicalHistory || "",
        allergies: allergies || "",
      };

      const patient = {
        patientId,
        firstName,
        lastName,
        email: email || "",
        gender: gender || "",
        bloodType: bloodType || "",
        clinicId: user.clinicId,
        encryptedData: encryptPHI(JSON.stringify(sensitiveData)),
        status: "active",
        createdAt: now,
        updatedAt: now,
        createdBy: user.userId,
      };

      if (userAccount) {
        patient.userId = userAccount.userId;
      }

      // Save patient
      const patientParams = {
        TableName: "clinic_patients",
        Item: patient,
      };

      await docClient.send(new PutCommand(patientParams));

      // Save user account if credentials were generated
      if (userAccount) {
        const userParams = {
          TableName: "clinic_users",
          Item: userAccount,
        };
        await docClient.send(new PutCommand(userParams));
      }

      // Prepare response (exclude sensitive data)
      const { encryptedData, ...safePatient } = patient;
      const response = {
        message: "Patient created successfully",
        patient: safePatient,
      };

      if (generateCredentials && email) {
        response.credentials = {
          username: generatedUsername,
          password: generatedPassword,
        };
      }

      res.status(201).json(response);
    } catch (error) {
      console.error("Create patient error:", error);
      next(error);
    }
  }
);

// Update patient
router.put(
  "/:patientId",
  [
    authenticate,
    authorizeRoleOrPermission(["super_admin", "clinic_admin"], ["patients:write"]),
    body("firstName").optional().trim().isLength({ min: 1, max: 50 }),
    body("lastName").optional().trim().isLength({ min: 1, max: 50 }),
    body("email").optional().isEmail().normalizeEmail(),
    body("phoneNumber").optional().isMobilePhone(),
    body("dateOfBirth").optional().isISO8601(),
    body("gender").optional().isIn(["male", "female", "other"]),
    body("bloodType")
      .optional()
      .isIn(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
    body("address").optional().trim().isLength({ max: 200 }),
    body("emergencyContact").optional().trim().isLength({ max: 100 }),
    body("emergencyPhone").optional().isMobilePhone(),
    body("medicalHistory").optional().trim(),
    body("allergies").optional().trim(),
    body("status").optional().isIn(["active", "inactive"]),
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

      const { patientId } = req.params;
      const updateData = req.body;
      const user = req.user;

      // Get existing patient
      const params = {
        TableName: "clinic_patients",
        Key: { patientId },
      };

      const result = await docClient.send(new GetCommand(params));
      if (!result.Item) {
        const error = new Error("Patient not found");
        error.statusCode = 404;
        return next(error);
      }

      const existingPatient = result.Item;

      // Check clinic access for non-super admins
      if (
        user.role !== "super_admin" &&
        user.clinicId !== existingPatient.clinicId
      ) {
        const error = new Error("Access denied");
        error.statusCode = 403;
        return next(error);
      }

      // Check email uniqueness if email is being updated
      if (updateData.email && updateData.email !== existingPatient.email) {
        const existingEmailParams = {
          TableName: "clinic_patients",
          IndexName: "patient-email-index",
          KeyConditionExpression: "email = :email",
          ExpressionAttributeValues: { ":email": updateData.email },
        };

        const existingEmailResult = await docClient.send(
          new QueryCommand(existingEmailParams)
        );
        if (existingEmailResult.Items.length > 0) {
          const error = new Error("Email already exists");
          error.statusCode = 400;
          return next(error);
        }
      }

      // Prepare update expression
      let updateExpression = "SET updatedAt = :now";
      let expressionAttributeValues = {
        ":now": new Date().toISOString(),
      };
      let expressionAttributeNames = {};

      // Basic fields
      const basicFields = [
        "firstName",
        "lastName",
        "email",
        "gender",
        "bloodType",
        "status",
      ];
      basicFields.forEach((field) => {
        if (updateData[field] !== undefined) {
          updateExpression += `, #${field} = :${field}`;
          expressionAttributeNames[`#${field}`] = field;
          expressionAttributeValues[`:${field}`] = updateData[field];
        }
      });

      // Handle encrypted sensitive data
      const sensitiveFields = [
        "phoneNumber",
        "dateOfBirth",
        "address",
        "emergencyContact",
        "emergencyPhone",
        "medicalHistory",
        "allergies",
      ];
      const hasSensitiveUpdates = sensitiveFields.some(
        (field) => updateData[field] !== undefined
      );

      if (hasSensitiveUpdates) {
        const currentSensitiveData = existingPatient.encryptedData
          ? JSON.parse(
              require("../utils/encryption").decryptPHI(
                existingPatient.encryptedData
              )
            )
          : {};

        const newSensitiveData = { ...currentSensitiveData };
        sensitiveFields.forEach((field) => {
          if (updateData[field] !== undefined) {
            newSensitiveData[field] = updateData[field];
          }
        });

        updateExpression += ", encryptedData = :encryptedData";
        expressionAttributeValues[":encryptedData"] = encryptPHI(
          JSON.stringify(newSensitiveData)
        );
      }

      // Perform update
      const updateParams = {
        TableName: "clinic_patients",
        Key: { patientId },
        UpdateExpression: updateExpression,
        ExpressionAttributeValues: expressionAttributeValues,
        ExpressionAttributeNames:
          Object.keys(expressionAttributeNames).length > 0
            ? expressionAttributeNames
            : undefined,
        ReturnValues: "ALL_NEW",
      };

      const updateResult = await docClient.send(
        new UpdateCommand(updateParams)
      );

      // Remove sensitive data from response
      const { encryptedData, ...safePatient } = updateResult.Attributes;

      res.json({
        message: "Patient updated successfully",
        patient: safePatient,
      });
    } catch (error) {
      console.error("Update patient error:", error);
      next(error);
    }
  }
);

// Delete patient (soft delete)
router.delete(
  "/:patientId",
  authenticate,
  authorizeRoleOrPermission(["super_admin", "clinic_admin"], ["patients:write"]),
  async (req, res, next) => {
    try {
      const { patientId } = req.params;
      const user = req.user;

      // Get patient
      const params = {
        TableName: "clinic_patients",
        Key: { patientId },
      };

      const result = await docClient.send(new GetCommand(params));
      if (!result.Item) {
        const error = new Error("Patient not found");
        error.statusCode = 404;
        return next(error);
      }

      const patient = result.Item;

      // Check clinic access for non-super admins
      if (user.role !== "super_admin" && user.clinicId !== patient.clinicId) {
        const error = new Error("Access denied");
        error.statusCode = 403;
        return next(error);
      }

      // Soft delete - deactivate patient
      const updateParams = {
        TableName: "clinic_patients",
        Key: { patientId },
        UpdateExpression:
          "SET #status = :status, updatedAt = :now, deactivatedBy = :deactivatedBy, deactivatedAt = :deactivatedAt",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":status": "inactive",
          ":now": new Date().toISOString(),
          ":deactivatedBy": user.userId,
          ":deactivatedAt": new Date().toISOString(),
        },
      };

      await docClient.send(new UpdateCommand(updateParams));

      // Also deactivate associated user account if exists
      if (patient.userId) {
        const userUpdateParams = {
          TableName: "clinic_users",
          Key: { userId: patient.userId },
          UpdateExpression:
            "SET #status = :status, updatedAt = :now, deactivatedBy = :deactivatedBy, deactivatedAt = :deactivatedAt, refreshToken = :null",
          ExpressionAttributeNames: {
            "#status": "status",
          },
          ExpressionAttributeValues: {
            ":status": "inactive",
            ":now": new Date().toISOString(),
            ":deactivatedBy": user.userId,
            ":deactivatedAt": new Date().toISOString(),
            ":null": null,
          },
        };

        await docClient.send(new UpdateCommand(userUpdateParams));
      }

      res.json({ message: "Patient removed successfully" });
    } catch (error) {
      console.error("Delete patient error:", error);
      next(error);
    }
  }
);

module.exports = router;
