"use client";

import React from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole } from "@/store/slices/authSlice";

// Import role-specific invoice components
import ClinicAdminInvoices from "../clinic-admin/invoices/page";
import { FileText } from "lucide-react";

// Loading component
const InvoicesLoading = () => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
      <p className="text-gray-600">Loading invoices...</p>
    </div>
  </div>
);

// Access denied component
const AccessDenied = () => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="inline-flex p-4 rounded-full bg-red-100 mb-4">
        <FileText className="h-12 w-12 text-red-500" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h3>
      <p className="text-gray-600">You don't have permission to view invoices.</p>
    </div>
  </div>
);

export default function UnifiedInvoicesPage() {
  const userRole = useAppSelector(selectUserRole);

  // Show loading if role is not yet determined
  if (!userRole) {
    return <InvoicesLoading />;
  }

  // Render appropriate invoices view based on user role
  switch (userRole) {
    case "super_admin":
    case "clinic_admin":
      // Admins see the invoices management interface
      return <ClinicAdminInvoices />;
      
    case "staff":
    case "patient":
    default:
      // Staff, patients and unknown roles are denied access
      return <AccessDenied />;
  }
}