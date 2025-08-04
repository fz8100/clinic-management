const express = require("express");
const { body, validationResult, query } = require("express-validator");
const { docClient } = require("../config/database");
const {
  QueryCommand,
  PutCommand,
  GetCommand,
  UpdateCommand,
  DeleteCommand,
} = require("@aws-sdk/lib-dynamodb");
const { authenticate, authorize } = require("../middleware/auth");
const { v4: uuidv4 } = require("uuid");

const router = express.Router();

// Create or update staff availability
router.post(
  "/",
  [
    authenticate,
    authorize("clinic_admin", "staff"),
    body("staffId").isUUID(),
    body("clinicId").isUUID(),
    body("date").isISO8601().toDate(),
    body("timeSlots").isArray({ min: 1 }),
    body("timeSlots.*.startTime").matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
    body("timeSlots.*.endTime").matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
    body("timeSlots.*.isAvailable").isBoolean(),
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

      const { staffId, clinicId, date, timeSlots, notes } = req.body;
      const user = req.user;

      // Authorization checks
      if (user.role === "staff" && user.userId !== staffId) {
        return res
          .status(403)
          .json({ error: "Staff can only manage their own availability" });
      }

      if (user.role !== "super_admin" && user.clinicId !== clinicId) {
        return res.status(403).json({ error: "Access denied to this clinic" });
      }

      // Validate time slots (minimum 10 minutes)
      for (const slot of timeSlots) {
        const start = new Date(`2000-01-01T${slot.startTime}:00`);
        const end = new Date(`2000-01-01T${slot.endTime}:00`);
        const diffMinutes = (end - start) / (1000 * 60);

        if (diffMinutes < 10) {
          return res.status(400).json({
            error: `Time slot ${slot.startTime}-${slot.endTime} is less than 10 minutes minimum`,
          });
        }

        if (start >= end) {
          return res.status(400).json({
            error: `Invalid time slot: ${slot.startTime}-${slot.endTime}`,
          });
        }
      }

      const dateString = new Date(date).toISOString().split("T")[0];
      const availabilityId = uuidv4();
      const now = new Date().toISOString();

      // Check if availability exists for this staff and date
      const existingParams = {
        TableName: "clinic_staff_availability",
        IndexName: "staff-availability-index",
        KeyConditionExpression: "staffId = :staffId AND #date = :date",
        ExpressionAttributeNames: { "#date": "date" },
        ExpressionAttributeValues: {
          ":staffId": staffId,
          ":date": dateString,
        },
      };

      const existingResult = await docClient.send(
        new QueryCommand(existingParams)
      );

      if (existingResult.Items.length > 0) {
        // Update existing availability
        const existingAvailability = existingResult.Items[0];

        const updateParams = {
          TableName: "clinic_staff_availability",
          Key: { availabilityId: existingAvailability.availabilityId },
          UpdateExpression:
            "SET timeSlots = :timeSlots, updatedAt = :updatedAt, updatedBy = :updatedBy",
          ExpressionAttributeValues: {
            ":timeSlots": timeSlots,
            ":updatedAt": now,
            ":updatedBy": user.userId,
          },
        };

        if (notes) {
          updateParams.UpdateExpression += ", notes = :notes";
          updateParams.ExpressionAttributeValues[":notes"] = notes;
        }

        updateParams.ReturnValues = "ALL_NEW";
        const result = await docClient.send(new UpdateCommand(updateParams));

        return res.json({
          message: "Staff availability updated successfully",
          availability: result.Attributes,
        });
      } else {
        // Create new availability
        const availability = {
          availabilityId,
          staffId,
          clinicId,
          date: dateString,
          timeSlots,
          notes: notes || "",
          createdAt: now,
          updatedAt: now,
          createdBy: user.userId,
          updatedBy: user.userId,
        };

        const params = {
          TableName: "clinic_staff_availability",
          Item: availability,
        };

        await docClient.send(new PutCommand(params));

        res.status(201).json({
          message: "Staff availability created successfully",
          availability,
        });
      }
    } catch (error) {
      console.error("Create/Update staff availability error:", error);
      next(error);
    }
  }
);

// Get staff availability
router.get(
  "/",
  [
    authenticate,
    query("clinicId").optional().isUUID(),
    query("staffId").optional().isUUID(),
    query("date").optional().isISO8601(),
    query("startDate").optional().isISO8601(),
    query("endDate").optional().isISO8601(),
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

      const { clinicId, staffId, date, startDate, endDate } = req.query;
      const user = req.user;

      let params = {
        TableName: "clinic_staff_availability",
      };

      if (staffId) {
        // Get availability for specific staff
        if (user.role === "staff" && user.userId !== staffId) {
          return res.status(403).json({ error: "Access denied" });
        }

        params.IndexName = "staff-availability-index";
        params.KeyConditionExpression = "staffId = :staffId";
        params.ExpressionAttributeValues = { ":staffId": staffId };

        if (date) {
          params.KeyConditionExpression += " AND #date = :date";
          params.ExpressionAttributeNames = { "#date": "date" };
          params.ExpressionAttributeValues[":date"] = date;
        } else if (startDate && endDate) {
          params.KeyConditionExpression +=
            " AND #date BETWEEN :startDate AND :endDate";
          params.ExpressionAttributeNames = { "#date": "date" };
          params.ExpressionAttributeValues[":startDate"] = startDate;
          params.ExpressionAttributeValues[":endDate"] = endDate;
        }
      } else if (clinicId) {
        // Get availability for clinic
        if (user.role !== "super_admin" && user.clinicId !== clinicId) {
          return res
            .status(403)
            .json({ error: "Access denied to this clinic" });
        }

        params.IndexName = "clinic-staff-availability-index";
        params.KeyConditionExpression = "clinicId = :clinicId";
        params.ExpressionAttributeValues = { ":clinicId": clinicId };

        if (date) {
          params.KeyConditionExpression += " AND #date = :date";
          params.ExpressionAttributeNames = { "#date": "date" };
          params.ExpressionAttributeValues[":date"] = date;
        } else if (startDate && endDate) {
          params.KeyConditionExpression +=
            " AND #date BETWEEN :startDate AND :endDate";
          params.ExpressionAttributeNames = { "#date": "date" };
          params.ExpressionAttributeValues[":startDate"] = startDate;
          params.ExpressionAttributeValues[":endDate"] = endDate;
        }
      } else {
        // Default based on user role - SECURE: Only return user's own data by default
        if (user.role === "staff") {
          // Staff can only see their own availability
          params.IndexName = "staff-availability-index";
          params.KeyConditionExpression = "staffId = :staffId";
          params.ExpressionAttributeValues = { ":staffId": user.userId };
        } else if (user.role === "clinic_admin") {
          // Clinic admins must explicitly specify what they want to see
          // Don't return all clinic data by default for security
          return res.status(400).json({ 
            error: "Missing required parameters. Please specify 'staffId' or 'clinicId' to retrieve availability data.",
            hint: "Use 'staffId' for specific staff or 'clinicId' for clinic-wide data"
          });
        } else if (user.role === "super_admin") {
          // Super admins must also be explicit about what they want
          return res.status(400).json({ 
            error: "Missing required parameters. Please specify 'staffId' or 'clinicId' to retrieve availability data.",
            hint: "Super admins must explicitly specify which data to retrieve"
          });
        } else {
          return res.status(403).json({ error: "Insufficient permissions" });
        }

        if (date) {
          params.KeyConditionExpression += " AND #date = :date";
          params.ExpressionAttributeNames = { "#date": "date" };
          params.ExpressionAttributeValues[":date"] = date;
        } else if (startDate && endDate) {
          params.KeyConditionExpression +=
            " AND #date BETWEEN :startDate AND :endDate";
          params.ExpressionAttributeNames = { "#date": "date" };
          params.ExpressionAttributeValues[":startDate"] = startDate;
          params.ExpressionAttributeValues[":endDate"] = endDate;
        }
      }

      const result = await docClient.send(new QueryCommand(params));

      res.json({
        availability: result.Items,
        count: result.Count,
      });
    } catch (error) {
      console.error("Get staff availability error:", error);
      next(error);
    }
  }
);

// Get available time slots for appointment booking
router.get(
  "/available-slots",
  [
    authenticate,
    query("staffId").isUUID(),
    query("date").isISO8601(),
    query("duration").optional().isInt({ min: 10 }),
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

      const { staffId, date, duration = 30 } = req.query;
      const user = req.user;

      // Get staff availability for the date
      const availabilityParams = {
        TableName: "clinic_staff_availability",
        IndexName: "staff-availability-index",
        KeyConditionExpression: "staffId = :staffId AND #date = :date",
        ExpressionAttributeNames: { "#date": "date" },
        ExpressionAttributeValues: {
          ":staffId": staffId,
          ":date": date,
        },
      };

      const availabilityResult = await docClient.send(
        new QueryCommand(availabilityParams)
      );

      if (availabilityResult.Items.length === 0) {
        return res.json({ availableSlots: [] });
      }

      const availability = availabilityResult.Items[0];
      const availableTimeSlots = availability.timeSlots.filter(
        (slot) => slot.isAvailable
      );

      // Get existing appointments for the date
      const appointmentsParams = {
        TableName: "clinic_appointments",
        IndexName: "staff-appointments-index",
        KeyConditionExpression:
          "staffId = :staffId AND begins_with(appointmentDate, :date)",
        ExpressionAttributeValues: {
          ":staffId": staffId,
          ":date": date,
        },
      };

      const appointmentsResult = await docClient.send(
        new QueryCommand(appointmentsParams)
      );
      const existingAppointments = appointmentsResult.Items.filter(
        (apt) => apt.status !== "cancelled" && apt.status !== "no-show"
      );

      // Calculate available slots
      const availableSlots = [];

      for (const timeSlot of availableTimeSlots) {
        const slotStart = new Date(`${date}T${timeSlot.startTime}:00`);
        const slotEnd = new Date(`${date}T${timeSlot.endTime}:00`);

        // Generate 10-minute intervals within this time slot
        let currentTime = new Date(slotStart);

        while (currentTime < slotEnd) {
          const proposedEndTime = new Date(
            currentTime.getTime() + duration * 60 * 1000
          );

          if (proposedEndTime <= slotEnd) {
            // Check if this slot conflicts with existing appointments
            const hasConflict = existingAppointments.some((appointment) => {
              const appointmentStart = new Date(appointment.appointmentDate);
              const appointmentEnd = new Date(
                appointmentStart.getTime() + appointment.duration * 60 * 1000
              );

              return (
                currentTime < appointmentEnd &&
                proposedEndTime > appointmentStart
              );
            });

            if (!hasConflict) {
              availableSlots.push({
                startTime: currentTime.toTimeString().substring(0, 5),
                endTime: proposedEndTime.toTimeString().substring(0, 5),
                duration: duration,
                date: date,
              });
            }
          }

          // Move to next 10-minute interval
          currentTime = new Date(currentTime.getTime() + 10 * 60 * 1000);
        }
      }

      res.json({ availableSlots });
    } catch (error) {
      console.error("Get available slots error:", error);
      next(error);
    }
  }
);

// Get availability for selected staff only
router.get(
  "/selected-staff-overview",
  [
    authenticate,
    authorize("clinic_admin", "super_admin"),
    query("staffId").isUUID(),
    query("date").isISO8601(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        console.error("Validation errors in selected-staff-overview:", errors.array());
        return res.status(400).json({ errors: errors.array() });
      }

      const { staffId, date } = req.query;
      const user = req.user;

      console.log("Selected staff overview request:", {
        staffId,
        date,
        userRole: user.role,
      });

      // Get staff member info
      const staffParams = {
        TableName: "clinic_users",
        Key: { userId: staffId }
      };

      const staffResult = await docClient.send(new GetCommand(staffParams));
      if (!staffResult.Item) {
        return res.status(404).json({ error: "Staff member not found" });
      }

      const staff = staffResult.Item;

      // Authorization check
      if (user.role !== "super_admin" && user.clinicId !== staff.clinicId) {
        console.error("Authorization failed:", {
          userRole: user.role,
          userClinicId: user.clinicId,
          staffClinicId: staff.clinicId,
        });
        return res.status(403).json({ error: "Access denied to this staff member" });
      }

      // Get availability for this staff for the specific date
      const availabilityParams = {
        TableName: "clinic_staff_availability",
        IndexName: "staff-availability-index",
        KeyConditionExpression: "staffId = :staffId AND #date = :date",
        ExpressionAttributeNames: { "#date": "date" },
        ExpressionAttributeValues: {
          ":staffId": staffId,
          ":date": date,
        },
      };

      const availabilityResult = await docClient.send(new QueryCommand(availabilityParams));
      const staffAvailability = availabilityResult.Items?.[0];

      // Get existing appointments for this staff for the date
      const appointmentsParams = {
        TableName: "clinic_appointments",
        IndexName: "staff-appointments-index",
        KeyConditionExpression:
          "staffId = :staffId AND begins_with(appointmentDate, :date)",
        ExpressionAttributeValues: {
          ":staffId": staffId,
          ":date": date,
        },
      };

      const appointmentsResult = await docClient.send(new QueryCommand(appointmentsParams));
      const appointments = appointmentsResult.Items.filter(
        (apt) => apt.status !== "cancelled" && apt.status !== "no-show"
      );

      // Create hourly breakdown (8 AM to 8 PM)
      const hourlySchedule = [];
      for (let hour = 8; hour < 20; hour++) {
        const timeSlot = `${hour.toString().padStart(2, "0")}:00`;

        // Check availability
        let isAvailable = false;
        if (staffAvailability) {
          const availableSlot = staffAvailability.timeSlots.find((slot) => {
            const slotStart = slot.startTime;
            const slotEnd = slot.endTime;
            return (
              slotStart <= timeSlot && slotEnd > timeSlot && slot.isAvailable
            );
          });
          if (availableSlot) {
            isAvailable = true;
          }
        }

        // Check for existing appointments in this hour
        const appointmentsInHour = appointments.filter((apt) => {
          const aptDate = new Date(apt.appointmentDate);
          const aptHour = aptDate.getHours();
          return aptHour === hour;
        });

        // Calculate how much of the hour is booked
        let totalBookedMinutes = 0;
        appointmentsInHour.forEach((apt) => {
          totalBookedMinutes += apt.duration;
        });

        // Hour is fully booked if no 10-minute slots are available
        const availableMinutesInHour = isAvailable ? 60 - totalBookedMinutes : 0;
        const isFullyBooked = availableMinutesInHour < 10;
        const isPartiallyBooked = totalBookedMinutes > 0 && !isFullyBooked;

        hourlySchedule.push({
          hour: timeSlot,
          isAvailable,
          isBooked: isFullyBooked,
          isPartiallyBooked,
          totalBookedMinutes,
          availableMinutes: availableMinutesInHour,
          appointments: appointmentsInHour.map(apt => ({
            appointmentId: apt.appointmentId,
            patientId: apt.patientId,
            type: apt.type,
            duration: apt.duration,
            status: apt.status,
            startTime: new Date(apt.appointmentDate)
              .toTimeString()
              .substring(0, 5),
          })),
        });
      }

      const staffOverview = {
        staffId: staff.userId,
        staffName: `${staff.firstName} ${staff.lastName}`,
        email: staff.email,
        specialization: staff.specialization || "General",
        hasAvailabilitySet: !!staffAvailability,
        availabilityNotes: staffAvailability?.notes || "",
        totalAppointments: appointments.length,
        hourlySchedule,
        timeSlots: staffAvailability?.timeSlots || [],
        lastUpdated: staffAvailability?.updatedAt || null,
      };

      res.json({
        date,
        staffOverview,
        totalAppointments: appointments.length,
      });
    } catch (error) {
      console.error("Get selected staff overview error:", error);
      console.error("Full error stack:", error.stack);
      next({
        error: "Failed to retrieve selected staff overview",
        details: error.message,
        stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
      });
    }
  }
);

// Get complete daily availability for all staff in a clinic
router.get(
  "/daily-overview",
  [
    authenticate,
    authorize("clinic_admin", "super_admin"),
    query("clinicId").isUUID(),
    query("date").isISO8601(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        console.error("Validation errors in daily-overview:", errors.array());
        return res.status(400).json({ errors: errors.array() });
      }

      const { clinicId, date } = req.query;
      const user = req.user;

      console.log("Daily overview request:", {
        clinicId,
        date,
        userRole: user.role,
      });

      // Authorization check
      if (user.role !== "super_admin" && user.clinicId !== clinicId) {
        console.error("Authorization failed:", {
          userRole: user.role,
          userClinicId: user.clinicId,
          requestedClinicId: clinicId,
        });
        return res.status(403).json({ error: "Access denied to this clinic" });
      }

      // Get all staff in the clinic
      console.log("Fetching staff members...");
      const staffParams = {
        TableName: "clinic_users",
        IndexName: "clinic-users-index",
        KeyConditionExpression: "clinicId = :clinicId",
        FilterExpression: "#role = :role AND #status = :status",
        ExpressionAttributeNames: {
          "#role": "role",
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":clinicId": clinicId,
          ":role": "staff",
          ":status": "active",
        },
      };

      let staffResult;
      try {
        staffResult = await docClient.send(new QueryCommand(staffParams));
        console.log(
          "Staff query successful, found:",
          staffResult.Items?.length || 0
        );
      } catch (staffError) {
        console.error("Error fetching staff:", staffError);
        return res.status(500).json({
          error: "Failed to fetch staff members",
          details: staffError.message,
        });
      }
      const staffMembers = staffResult.Items;

      // Get availability for all staff for the specific date
      console.log("Fetching availability data...");
      const availabilityParams = {
        TableName: "clinic_staff_availability",
        IndexName: "clinic-staff-availability-index",
        KeyConditionExpression: "clinicId = :clinicId AND #date = :date",
        ExpressionAttributeNames: { "#date": "date" },
        ExpressionAttributeValues: {
          ":clinicId": clinicId,
          ":date": date,
        },
      };

      let availabilityResult;
      try {
        availabilityResult = await docClient.send(
          new QueryCommand(availabilityParams)
        );
        console.log(
          "Availability query successful, found:",
          availabilityResult.Items?.length || 0
        );
      } catch (availabilityError) {
        console.error("Error fetching availability:", availabilityError);
        return res.status(500).json({
          error: "Failed to fetch availability data",
          details: availabilityError.message,
        });
      }
      const availabilityData = availabilityResult.Items;

      // Get existing appointments for all staff for the date
      console.log("Fetching appointments...");
      const appointmentsParams = {
        TableName: "clinic_appointments",
        IndexName: "clinic-appointments-index",
        KeyConditionExpression:
          "clinicId = :clinicId AND begins_with(appointmentDate, :date)",
        ExpressionAttributeValues: {
          ":clinicId": clinicId,
          ":date": date,
        },
      };

      let appointmentsResult;
      try {
        appointmentsResult = await docClient.send(
          new QueryCommand(appointmentsParams)
        );
        console.log(
          "Appointments query successful, found:",
          appointmentsResult.Items?.length || 0
        );
      } catch (appointmentsError) {
        console.error("Error fetching appointments:", appointmentsError);
        return res.status(500).json({
          error: "Failed to fetch appointments",
          details: appointmentsError.message,
        });
      }
      const appointments = appointmentsResult.Items.filter(
        (apt) => apt.status !== "cancelled" && apt.status !== "no-show"
      );

      // Build comprehensive daily overview
      const dailyOverview = staffMembers.map((staff) => {
        const staffAvailability = availabilityData.find(
          (av) => av.staffId === staff.userId
        );
        const staffAppointments = appointments.filter(
          (apt) => apt.staffId === staff.userId
        );

        // Create hourly breakdown (8 AM to 8 PM)
        const hourlySchedule = [];
        for (let hour = 8; hour < 20; hour++) {
          const timeSlot = `${hour.toString().padStart(2, "0")}:00`;
          const nextHour = `${(hour + 1).toString().padStart(2, "0")}:00`;

          // Check availability
          let isAvailable = false;
          let availabilityNotes = "";

          if (staffAvailability) {
            const availableSlot = staffAvailability.timeSlots.find((slot) => {
              const slotStart = slot.startTime;
              const slotEnd = slot.endTime;
              return (
                slotStart <= timeSlot && slotEnd > timeSlot && slot.isAvailable
              );
            });

            if (availableSlot) {
              isAvailable = true;
            }
            availabilityNotes = staffAvailability.notes || "";
          }

          // Check for existing appointments in this hour
          const appointmentsInHour = staffAppointments.filter((apt) => {
            const aptDate = new Date(apt.appointmentDate);
            const aptHour = aptDate.getHours();
            return aptHour === hour;
          });

          // Calculate how much of the hour is booked
          let totalBookedMinutes = 0;
          appointmentsInHour.forEach((apt) => {
            totalBookedMinutes += apt.duration;
          });

          // Hour is fully booked if no 10-minute slots are available
          const availableMinutesInHour = isAvailable ? 60 - totalBookedMinutes : 0;
          const isFullyBooked = availableMinutesInHour < 10;
          const isPartiallyBooked = totalBookedMinutes > 0 && !isFullyBooked;

          hourlySchedule.push({
            hour: timeSlot,
            isAvailable,
            isBooked: isFullyBooked,
            isPartiallyBooked,
            totalBookedMinutes,
            availableMinutes: availableMinutesInHour,
            appointments: appointmentsInHour.map(apt => ({
              appointmentId: apt.appointmentId,
              patientId: apt.patientId,
              type: apt.type,
              duration: apt.duration,
              status: apt.status,
              startTime: new Date(apt.appointmentDate)
                .toTimeString()
                .substring(0, 5),
            })),
            // For backward compatibility, include single appointment
            appointment: appointmentsInHour.length > 0 ? {
              appointmentId: appointmentsInHour[0].appointmentId,
              patientId: appointmentsInHour[0].patientId,
              type: appointmentsInHour[0].type,
              duration: appointmentsInHour[0].duration,
              status: appointmentsInHour[0].status,
              startTime: new Date(appointmentsInHour[0].appointmentDate)
                .toTimeString()
                .substring(0, 5),
            } : null,
          });
        }

        return {
          staffId: staff.userId,
          staffName: `${staff.firstName} ${staff.lastName}`,
          email: staff.email,
          specialization: staff.specialization || "General",
          hasAvailabilitySet: !!staffAvailability,
          availabilityNotes: staffAvailability?.notes || "",
          totalAppointments: staffAppointments.length,
          hourlySchedule,
          timeSlots: staffAvailability?.timeSlots || [],
          lastUpdated: staffAvailability?.updatedAt || null,
        };
      });

      const sortedDailyOverview = dailyOverview?.sort((a, b) => {
        // Sort by availability first, then by name
        if (a.hasAvailabilitySet && !b.hasAvailabilitySet) return -1;
        if (!a.hasAvailabilitySet && b.hasAvailabilitySet) return 1;
        return a.staffName.localeCompare(b.staffName);
      });

      console.log(
        "Returning daily overview with",
        dailyOverview.length,
        "staff members"
      );

      res.json({
        date,
        clinicId,
        staffOverview: sortedDailyOverview,
        totalStaff: staffMembers.length,
        totalWithAvailability: dailyOverview.filter((s) => s.hasAvailabilitySet)
          .length,
        totalAppointments: appointments.length,
      });
    } catch (error) {
      console.error("Get daily overview error:", error);
      console.error("Full error stack:", error.stack);
      next({
        error: "Failed to retrieve daily overview",
        details: error.message,
        stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
      });
    }
  }
);

// Delete staff availability
router.delete(
  "/:availabilityId",
  [authenticate, authorize("clinic_admin", "staff")],
  async (req, res, next) => {
    try {
      const { availabilityId } = req.params;
      const user = req.user;

      // Get availability to check ownership
      const getParams = {
        TableName: "clinic_staff_availability",
        Key: { availabilityId },
      };

      const result = await docClient.send(new GetCommand(getParams));
      if (!result.Item) {
        return res.status(404).json({ error: "Availability not found" });
      }

      const availability = result.Item;

      // Authorization checks
      if (user.role === "staff" && user.userId !== availability.staffId) {
        return res.status(403).json({ error: "Access denied" });
      }

      if (
        user.role !== "super_admin" &&
        user.clinicId !== availability.clinicId
      ) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Delete availability
      const deleteParams = {
        TableName: "clinic_staff_availability",
        Key: { availabilityId },
      };

      await docClient.send(new DeleteCommand(deleteParams));

      res.json({ message: "Staff availability deleted successfully" });
    } catch (error) {
      console.error("Delete staff availability error:", error);
      next(error);
    }
  }
);

module.exports = router;
