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
