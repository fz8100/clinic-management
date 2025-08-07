"use client";

import React, { Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole } from "@/store/slices/authSlice";
import { useTranslation } from "@/hooks/useTranslation";
import { User } from "lucide-react";

// Dynamic imports for role-based code splitting
const ClinicAdminStaffManagement = React.lazy(() => 
  import("./clinic-admin-staff").then(module => ({ 
    default: module.default 
  }))
);

// Loading component
const StaffLoading: React.FC<{ t: (key: string) => string }> = ({ t }) => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
      <p className="text-gray-600">{t('STAFF.LOADING')}</p>
    </div>
  </div>
);

// Access denied component
const AccessDenied: React.FC<{ t: (key: string) => string }> = ({ t }) => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="inline-flex p-4 rounded-full bg-red-100 mb-4">
        <User className="h-12 w-12 text-red-500" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('STAFF.ACCESS_DENIED')}</h3>
      <p className="text-gray-600">{t('STAFF.NO_PERMISSION')}</p>
    </div>
  </div>
);

// Staff profile component for staff users
const StaffProfile = () => {
  const router = useRouter();

  React.useEffect(() => {
    // Redirect staff users to their profile page
    router.replace("/profile");
  }, [router]);

  return <StaffLoading t={t} />;
};

export default function UnifiedStaffPage() {
  const { t } = useTranslation();
  const userRole = useAppSelector(selectUserRole);

  // Show loading if role is not yet determined
  if (!userRole) {
    return <StaffLoading t={t} />;
  }

  // Render appropriate staff view based on user role with dynamic loading
  switch (userRole) {
    case "super_admin":
    case "clinic_admin":
      // Admins see the staff management interface (lazy loaded)
      return (
        <Suspense fallback={<StaffLoading t={t} />}>
          <ClinicAdminStaffManagement />
        </Suspense>
      );
      
    case "staff":
      // Staff users get redirected to their profile
      return <StaffProfile />;
      
    case "patient":
    default:
      // Patients and unknown roles are denied access
      return <AccessDenied t={t} />;
  }
}