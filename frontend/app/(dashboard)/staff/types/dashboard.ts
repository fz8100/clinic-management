// Staff Dashboard Module Types

export interface DashboardStats {
  todayAppointments: number;
  weeklyAppointments: number;
  completionRate: number;
  pendingToday: number;
  completedToday: number;
  nextAppointmentTime?: string;
  nextAppointmentDate?: string;
}

export interface DashboardAppointment {
  appointmentId: string;
  patientId: string;
  patientName?: string;
  appointmentDate: string;
  duration: number;
  type: string;
  status: string;
  notes?: string;
  isToday: boolean;
  isUpcoming: boolean;
}

export interface QuickAction {
  id: string;
  title: string;
  description: string;
  icon: string;
  href: string;
  variant: 'primary' | 'secondary' | 'success' | 'warning' | 'info';
  count?: number;
}

export interface DashboardMetrics {
  appointments: {
    total: number;
    today: number;
    thisWeek: number;
    completed: number;
    pending: number;
    cancelled: number;
  };
  patients: {
    total: number;
    active: number;
    newThisMonth: number;
  };
  performance: {
    completionRate: number;
    averageSessionTime: number;
    patientSatisfaction: number;
  };
}

export interface DashboardTimeSlot {
  time: string;
  appointment?: DashboardAppointment;
  isAvailable: boolean;
  isPast: boolean;
}

export interface DashboardDay {
  date: string;
  appointments: DashboardAppointment[];
  availableSlots: number;
  isToday: boolean;
}

export interface StaffScheduleOverview {
  totalSlots: number;
  bookedSlots: number;
  availableSlots: number;
  utilizationRate: number;
  nextAvailableSlot?: string;
}