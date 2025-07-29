import { z } from "zod";
export interface Appointment {
  appointmentId: string;
  patientId: string;
  staffId: string;
  clinicId: string;
  appointmentDate: string;
  duration: number;
  type: "consultation" | "checkup" | "procedure" | "follow-up";
  status:
    | "scheduled"
    | "confirmed"
    | "in-progress"
    | "completed"
    | "cancelled"
    | "no-show";
  notes: string;
  diagnosis?: string;
  medications?: string;
  followUpRequired?: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  patientName: string;
}

// not being used, might be deleted later
export interface Patient {
  patientId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
}

// Form validation schema
export const appointmentSchema = z.object({
  patientId: z.string().uuid("Please select a patient"),
  staffId: z.string().uuid("Please select a staff member"),
  appointmentDate: z.string().min(1, "Please select a date and time"),
  duration: z
    .number()
    .min(10, "Minimum duration is 10 minutes")
    .max(480, "Maximum duration is 8 hours"),
  type: z.enum(["consultation", "checkup", "procedure", "follow-up"], {
    required_error: "Please select appointment type",
  }),
  notes: z.string().optional(),
});

export type AppointmentFormData = z.infer<typeof appointmentSchema>;
