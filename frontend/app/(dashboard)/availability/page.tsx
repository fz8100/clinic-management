"use client";

import React from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole } from "@/store/slices/authSlice";

// Import role-specific availability components
import StaffAvailability from "../staff/availability/page";
import { Calendar } from "lucide-react";

// Loading component
const AvailabilityLoading = () => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
      <p className="text-gray-600">Loading availability...</p>
    </div>
  </div>
);

// Access denied component
const AccessDenied = () => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="inline-flex p-4 rounded-full bg-red-100 mb-4">
        <Calendar className="h-12 w-12 text-red-500" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h3>
      <p className="text-gray-600">Only staff members can manage availability.</p>
    </div>
  </div>
);

export default function UnifiedAvailabilityPage() {
  const userRole = useAppSelector(selectUserRole);

  // Show loading if role is not yet determined
  if (!userRole) {
    return <AvailabilityLoading />;
  }

  // Render appropriate availability view based on user role
  switch (userRole) {
    case "staff":
      // Staff members see their availability management interface
      return <StaffAvailability />;
      
    case "super_admin":
    case "clinic_admin":
    case "patient":
    default:
      // Admin, patients and unknown roles are denied access to staff availability
      return <AccessDenied />;
  }
}