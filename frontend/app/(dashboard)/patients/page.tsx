"use client";

import React from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole } from "@/store/slices/authSlice";
import { useTranslation } from "@/hooks/useTranslation";

// Import role-specific patient components
import ClinicAdminPatients from "../clinic-admin/patients/page";
import StaffPatients from "../staff/patients/page";
import { User } from "lucide-react";

// Loading component
const PatientsLoading: React.FC<{ t: (key: string) => string }> = ({ t }) => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
      <p className="text-gray-600">{t('PATIENTS.LOADING')}</p>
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
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('PATIENTS.ACCESS_DENIED')}</h3>
      <p className="text-gray-600">{t('PATIENTS.NO_PERMISSION')}</p>
    </div>
  </div>
);

export default function UnifiedPatientsPage() {
  const { t } = useTranslation();
  const userRole = useAppSelector(selectUserRole);

  // Show loading if role is not yet determined
  if (!userRole) {
    return <PatientsLoading t={t} />;
  }

  // Render appropriate patients view based on user role
  switch (userRole) {
    case "super_admin":
    case "clinic_admin":
      // Admins see all patients management interface
      return <ClinicAdminPatients />;
      
    case "staff":
      // Staff see only their assigned patients
      return <StaffPatients />;
      
    case "patient":
    default:
      // Patients and unknown roles are denied access
      return <AccessDenied t={t} />;
  }
}