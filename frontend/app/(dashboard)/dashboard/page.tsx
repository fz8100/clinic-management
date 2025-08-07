"use client";

import React, { Suspense } from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectIsAuthenticated } from "@/store/slices/authSlice";
import { useTranslation } from "@/hooks/useTranslation";
import { Activity } from "lucide-react";

// Dynamic imports for role-specific dashboard components
const SuperAdminDashboard = React.lazy(() => import("../super-admin/page"));
const ClinicAdminDashboard = React.lazy(() => import("../clinic-admin/page"));
const StaffDashboard = React.lazy(() => import("../staff/page"));
const PatientDashboard = React.lazy(() => import("../patient/page"));

// Modern Loading component
const DashboardLoading: React.FC<{ t: (key: string) => string }> = ({ t }) => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="inline-flex p-4 rounded-full bg-blue-100 mb-6">
        <div className="relative">
          <Activity className="h-12 w-12 text-blue-500 animate-pulse" />
          <div className="absolute inset-0 rounded-full bg-blue-500 opacity-20 animate-ping" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('DASHBOARD.LOADING')}</h3>
      <p className="text-gray-600">{t('DASHBOARD.PREPARING')}</p>
      <div className="mt-4 flex justify-center">
        <div className="flex space-x-1">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  </div>
);

export default function DashboardPage() {
  const { t } = useTranslation();
  const userRole = useAppSelector(selectUserRole);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  // Show loading if not authenticated or role not determined
  if (!isAuthenticated || !userRole) {
    return <DashboardLoading t={t} />;
  }

  // Render role-specific dashboard with dynamic loading
  switch (userRole) {
    case "super_admin":
      return (
        <Suspense fallback={<DashboardLoading t={t} />}>
          <SuperAdminDashboard />
        </Suspense>
      );
    case "clinic_admin":
      return (
        <Suspense fallback={<DashboardLoading t={t} />}>
          <ClinicAdminDashboard />
        </Suspense>
      );
    case "staff":
      return (
        <Suspense fallback={<DashboardLoading t={t} />}>
          <StaffDashboard />
        </Suspense>
      );
    case "patient":
      return (
        <Suspense fallback={<DashboardLoading t={t} />}>
          <PatientDashboard />
        </Suspense>
      );
    default:
      // Show error for invalid roles
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="inline-flex p-4 rounded-full bg-red-100 mb-4">
              <Activity className="h-12 w-12 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {t('DASHBOARD.INVALID_ROLE')}
            </h3>
            <p className="text-gray-600">
              {t('DASHBOARD.CONTACT_ADMIN')}
            </p>
          </div>
        </div>
      );
  }
}