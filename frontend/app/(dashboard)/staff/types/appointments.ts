// Staff Appointments Module Types

export interface AppointmentEvent extends Event {
  id: string;
  appointmentId: string;
  patientName?: string;
  staffName: string;
  type: string;
  status: string;
  duration: number;
  notes?: string;
  staffId: string;
  firstName?: string;
  lastName?: string;
}

export interface AvailabilityEvent extends Event {
  id: string;
  type: "availability";
  staffId: string;
  staffName: string;
  isAvailable: boolean;
  availabilityId: string;
}

export interface CalendarEvent extends Event {
  id: string;
  resource?: {
    type: "summary" | "appointment" | "availability";
    appointments?: AppointmentEvent[];
    dateKey?: string;
    appointment?: AppointmentEvent;
    title?: string;
  };
}

export interface AppointmentFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  status?: string[];
  type?: string[];
  searchTerm?: string;
}

export interface AppointmentStats {
  total: number;
  completed: number;
  upcoming: number;
  cancelled: number;
  completionRate: number;
}

export interface AppointmentWithPatient {
  appointmentId: string;
  patientId: string;
  patientName?: string;
  patientEmail?: string;
  patientPhone?: string;
  appointmentDate: string;
  duration: number;
  type: string;
  status: string;
  notes?: string;
  diagnosis?: string;
  medications?: string;
  followUpRequired?: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}