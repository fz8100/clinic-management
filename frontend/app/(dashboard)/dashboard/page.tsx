"use client";

import { useEffect, lazy, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectIsAuthenticated } from "@/store/slices/authSlice";

// Lazy load the dashboard components
const ClinicAdminDashboard = lazy(() => import("../clinic-admin/page"));
const StaffDashboard = lazy(() => import("../staff/page"));
const PatientDashboard = lazy(() => import("../patient/page"));
const SuperAdminDashboard = lazy(() => import("../super-admin/page"));

// Loading component
const DashboardLoading = () => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500 mx-auto mb-4" />
      <p className="text-muted-foreground">Loading dashboard...</p>
    </div>
  </div>
);

export default function DashboardPage() {
  const router = useRouter();
  const userRole = useAppSelector(selectUserRole);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }
  }, [isAuthenticated, router]);

  // Show loading if not authenticated
  if (!isAuthenticated) {
    return <DashboardLoading />;
  }

  // Render appropriate dashboard based on user role
  const renderDashboard = () => {
    switch (userRole) {
      case "super_admin":
        return <SuperAdminDashboard />;
      case "clinic_admin":
        return <ClinicAdminDashboard />;
      case "staff":
        return <StaffDashboard />;
      case "patient":
        return <PatientDashboard />;
      default:
        return (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <h3 className="mt-2 text-sm font-medium text-foreground">
                Invalid User Role
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Please contact your administrator.
              </p>
            </div>
          </div>
        );
    }
  };

  return (
    <Suspense fallback={<DashboardLoading />}>
      {renderDashboard()}
    </Suspense>
  );
}