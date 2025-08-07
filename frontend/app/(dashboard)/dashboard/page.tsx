"use client";

import React, { Suspense } from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectIsAuthenticated } from "@/store/slices/authSlice";
import { Activity } from "lucide-react";

// Dynamic imports for role-specific dashboard components
const SuperAdminDashboard = React.lazy(() => import("../super-admin/page"));
const ClinicAdminDashboard = React.lazy(() => import("./clinic-admin-dashboard"));
const StaffDashboard = React.lazy(() => import("../staff/page"));
const PatientDashboard = React.lazy(() => import("../patient/page"));

// Modern Loading component
const DashboardLoading = () => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="inline-flex p-4 rounded-full bg-blue-100 mb-6">
        <div className="relative">
          <Activity className="h-12 w-12 text-blue-500 animate-pulse" />
          <div className="absolute inset-0 rounded-full bg-blue-500 opacity-20 animate-ping" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Loading Dashboard</h3>
      <p className="text-gray-600">Preparing your personalized experience...</p>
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
  const userRole = useAppSelector(selectUserRole);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  // Show loading if not authenticated or role not determined
  if (!isAuthenticated || !userRole) {
    return <DashboardLoading />;
  }

  // Render role-specific dashboard with dynamic loading
  switch (userRole) {
    case "super_admin":
      return (
        <Suspense fallback={<DashboardLoading />}>
          <SuperAdminDashboard />
        </Suspense>
      );
    case "clinic_admin":
      return (
        <Suspense fallback={<DashboardLoading />}>
          <ClinicAdminDashboard />
        </Suspense>
      );
    case "staff":
      return (
        <Suspense fallback={<DashboardLoading />}>
          <StaffDashboard />
        </Suspense>
      );
    case "patient":
      return (
        <Suspense fallback={<DashboardLoading />}>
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
              Invalid User Role
            </h3>
            <p className="text-gray-600">
              Please contact your administrator for access.
            </p>
          </div>
        </div>
      );
  }
}