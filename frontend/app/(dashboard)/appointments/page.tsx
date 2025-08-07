"use client";

import React, { Suspense } from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole } from "@/store/slices/authSlice";
import { useTranslation } from "@/hooks/useTranslation";

// Dynamic imports for role-based code splitting
const ClinicAdminAppointments = React.lazy(() => import("./clinic-admin-appointments"));
const StaffAppointments = React.lazy(() => import("../staff/appointments/page"));
const PatientDashboard = React.lazy(() => import("../patient/page"));

// Loading component
const AppointmentsLoading: React.FC<{ t: (key: string) => string }> = ({ t }) => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
      <p className="text-gray-600">{t('APPOINTMENTS.LOADING')}</p>
    </div>
  </div>
);

// Access denied component
const AccessDenied: React.FC<{ t: (key: string) => string }> = ({ t }) => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="inline-flex p-4 rounded-full bg-red-100 mb-4">
        <svg className="h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.996-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('APPOINTMENTS.ACCESS_DENIED')}</h3>
      <p className="text-gray-600">{t('APPOINTMENTS.NO_PERMISSION')}</p>
    </div>
  </div>
);

export default function UnifiedAppointmentsPage() {
  const { t } = useTranslation();
  const userRole = useAppSelector((state: any) => state.auth?.user?.role);
  const clinicId = useAppSelector((state: any) => state.auth?.user?.clinicId);
  const isAuthenticated = useAppSelector((state: any) => state.auth?.isAuthenticated);
  const isInitializing = useAppSelector((state: any) => state.auth?.initializing);

  // Show loading if role is not yet determined or still initializing
  if (!userRole || !isAuthenticated || isInitializing || !clinicId) {
    return <AppointmentsLoading t={t} />;
  }

  // Render appropriate appointments view based on user role with dynamic loading
  switch (userRole) {
    case "super_admin":
    case "clinic_admin":
      // Clinic admins and super admins see the full calendar view with all appointments
      return (
        <Suspense fallback={<AppointmentsLoading t={t} />}>
          <ClinicAdminAppointments />
        </Suspense>
      );
      
    case "staff":
      // Staff members see their own appointments in a list view
      return (
        <Suspense fallback={<AppointmentsLoading t={t} />}>
          <StaffAppointments />
        </Suspense>
      );
      
    case "patient":
      // Patients see their dashboard (includes appointments and health info)
      return (
        <Suspense fallback={<AppointmentsLoading t={t} />}>
          <PatientDashboard />
        </Suspense>
      );
      
    default:
      // Unknown role - deny access
      return <AccessDenied t={t} />;
  }
}