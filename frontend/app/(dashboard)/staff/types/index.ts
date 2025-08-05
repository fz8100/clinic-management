// Staff Module Types - Main Export File

// Dashboard Types
export type {
  DashboardStats,
  DashboardAppointment,
  QuickAction,
  DashboardMetrics,
  DashboardTimeSlot,
  DashboardDay,
  StaffScheduleOverview
} from './dashboard';

// Appointments Types
export type {
  AppointmentEvent,
  AvailabilityEvent,
  CalendarEvent,
  AppointmentFilters,
  AppointmentStats,
  AppointmentWithPatient
} from './appointments';

// Patients Types
export type {
  PatientOverview,
  PatientAppointmentHistory,
  PatientStats,
  PatientFilters,
  PatientDetailData,
  PatientSearchResult
} from './patients';

// Profile Types
export type {
  ProfileFormData,
  ProfileUpdateData,
  PasswordStrength,
  ProfileImageUploadConfig,
  StaffProfile,
  ProfileStats,
  ProfileActivity
} from './profile';

// Common Staff Types
export interface StaffBaseProps {
  className?: string;
  isLoading?: boolean;
  error?: string | null;
}

export interface StaffPageProps extends StaffBaseProps {
  title?: string;
  description?: string;
}

export interface StaffModalProps extends StaffBaseProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void;
}

export interface StaffTableProps extends StaffBaseProps {
  data: any[];
  columns: any[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    pageSize: number;
    total: number;
  };
  onPageChange?: (page: number) => void;
  onSort?: (column: string, direction: 'asc' | 'desc') => void;
}

export interface StaffFilterProps extends StaffBaseProps {
  filters: Record<string, any>;
  onFilterChange: (filters: Record<string, any>) => void;
  onReset: () => void;
}

// API Response Types
export interface StaffApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

export interface StaffPaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  message?: string;
  error?: string;
}