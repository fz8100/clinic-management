// Patient-related type definitions for production-ready code

export interface Patient {
  patientId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  bloodType?: string;
  status?: 'active' | 'inactive' | 'pending';
  profileImage?: string;
  medicalHistory?: string;
  allergies?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  createdAt: string;
  updatedAt: string;
  clinicId?: string;
}

export interface Appointment {
  appointmentId: string;
  patientId: string;
  staffId?: string;
  clinicId?: string;
  appointmentDate: string;
  duration: number;
  type: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

export interface TreatmentNote {
  noteId: string;
  patientId: string;
  appointmentId?: string;
  content: string;
  category: 'consultation' | 'diagnosis' | 'treatment' | 'medication' | 'procedure' | 'follow-up';
  date: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName: string;
}

export interface SOAPNote {
  noteId: string;
  patientId: string;
  appointmentId?: string;
  templateId?: string;
  templateName?: string;
  soapData: {
    subjective?: {
      responses: Record<string, { value: string }>;
    };
    objective?: {
      responses: Record<string, { value: string }>;
    };
    assessment?: {
      responses: Record<string, { value: string }>;
    };
    plan?: {
      responses: Record<string, { value: string }>;
    };
  };
  finalized: boolean;
  finalizedAt?: string;
  finalizedBy?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName: string;
}

export interface PatientRecall {
  recallId: string;
  patientId: string;
  type: 'checkup' | 'followup' | 'vaccination' | 'screening';
  title: string;
  description?: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'overdue' | 'scheduled' | 'completed' | 'cancelled';
  reminderIntervalDays: number;
  autoSendReminder: boolean;
  notificationMethod: 'email' | 'sms' | 'both';
  notificationCount: number;
  lastNotified?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface SubTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export interface NavigationItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  count?: number;
  hasSubTabs?: boolean;
  subTabs?: SubTabItem[];
}

export interface SectionProps {
  patient: Patient;
}

export interface AppointmentsSectionProps extends SectionProps {
  appointments: Appointment[];
}

export interface TreatmentNotesSectionProps extends SectionProps {
  notes: TreatmentNote[];
}

export interface SOAPNotesSectionProps extends SectionProps {
  soapNotes: SOAPNote[];
  isLoading: boolean;
}

export interface RecallsSectionProps extends SectionProps {
  // Additional props can be added as needed
}

export type UserRole = 'clinic_admin' | 'super_admin' | 'staff' | 'patient';

export interface PatientProfileProps {
  patient: Patient;
  activeSection: string;
  setActiveSection: (section: string) => void;
  navigationItems: NavigationItem[];
  userRole: UserRole;
  backPath: string;
  editPath?: string;
  children: React.ReactNode;
  sectionDescriptions?: Record<string, string>;
}