// Staff Patients Module Types

export interface PatientOverview {
  patientId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  emergencyContact?: string;
  medicalHistory?: string;
  allergies?: string;
  currentMedications?: string;
  insuranceProvider?: string;
  insurancePolicyNumber?: string;
  profileImageUrl?: string;
  lastVisit?: string;
  nextAppointment?: string;
  totalVisits: number;
  createdAt: string;
  updatedAt: string;
  clinicId: string;
}

export interface PatientAppointmentHistory {
  appointmentId: string;
  appointmentDate: string;
  type: string;
  status: string;
  duration: number;
  notes?: string;
  diagnosis?: string;
  medications?: string;
  followUpRequired?: boolean;
  staffId: string;
  staffName?: string;
}

export interface PatientStats {
  totalPatients: number;
  newPatientsThisMonth: number;
  activePatients: number;
  upcomingAppointments: number;
}

export interface PatientFilters {
  searchTerm?: string;
  appointmentStatus?: string[];
  visitDateRange?: {
    start: Date;
    end: Date;
  };
  hasUpcomingAppointments?: boolean;
}

export interface PatientDetailData {
  patient: PatientOverview;
  appointments: PatientAppointmentHistory[];
  stats: {
    totalVisits: number;
    completedVisits: number;
    cancelledVisits: number;
    upcomingVisits: number;
    lastVisitDate?: string;
    nextVisitDate?: string;
  };
}

export interface PatientSearchResult {
  patientId: string;
  name: string;
  email?: string;
  phone?: string;
  lastVisit?: string;
  nextAppointment?: string;
  totalVisits: number;
  status: 'active' | 'inactive';
}