// Dashboard Types

export interface DashboardStats {
  totalStaff: number;
  totalAppointments: number;
  totalPatients: number;
  totalRevenue: number;
  totalInventoryValue: number;
  criticalAlerts: number;
}

export interface AppointmentTrend {
  date: string;
  count: number;
}

export interface AppointmentStatus {
  status: string;
  count: number;
  color: string;
}

export interface InventoryAlert {
  productId: string;
  productName: string;
  currentStock: number;
  minimumStock: number;
  category: string;
}