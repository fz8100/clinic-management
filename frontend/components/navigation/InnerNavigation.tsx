"use client";

import React, { useState, useTransition, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeft, Plus, Edit, Eye, Settings, MoreHorizontal } from "lucide-react";
import OptimizedLink from "./OptimizedLink";

interface InnerNavigationProps {
  title: string;
  description?: string;
  backPath?: string;
  actions?: InnerNavAction[];
  children?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
}

interface InnerNavAction {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
}

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export default function InnerNavigation({
  title,
  description,
  backPath,
  actions = [],
  children,
  breadcrumbs = []
}: InnerNavigationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const handleBack = useCallback(() => {
    if (backPath) {
      startTransition(() => {
        router.push(backPath);
      });
    } else {
      router.back();
    }
  }, [router, backPath]);

  const handleActionClick = useCallback((action: InnerNavAction, index: number) => {
    if (action.disabled) return;

    if (action.href) {
      setLoadingAction(action.label);
      startTransition(() => {
        router.push(action.href!);
        setTimeout(() => setLoadingAction(null), 500);
      });
    } else if (action.onClick) {
      action.onClick();
    }
  }, [router]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Breadcrumbs */}
      {breadcrumbs.length > 0 && (
        <nav className="flex items-center space-x-2 text-sm text-gray-500">
          {breadcrumbs.map((item, index) => (
            <React.Fragment key={index}>
              {item.href ? (
                <OptimizedLink
                  href={item.href}
                  className="hover:text-blue-600 transition-colors duration-200"
                  showLoader={false}
                >
                  {item.label}
                </OptimizedLink>
              ) : (
                <span className="text-gray-700 font-medium">{item.label}</span>
              )}
              {index < breadcrumbs.length - 1 && (
                <span className="text-gray-400">/</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          {(backPath || pathname !== "/dashboard") && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleBack}
              disabled={isPending}
              className="h-9 px-3"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          )}
          
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            {description && (
              <p className="text-sm text-gray-600 mt-1">{description}</p>
            )}
          </div>
        </div>

        {/* Actions */}
        {actions.length > 0 && (
          <div className="flex items-center space-x-3">
            {actions.map((action, index) => (
              <ActionButton
                key={index}
                action={action}
                isLoading={loadingAction === action.label}
                onClick={() => handleActionClick(action, index)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      {children && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.3 }}
        >
          {children}
        </motion.div>
      )}
    </motion.div>
  );
}

function ActionButton({
  action,
  isLoading,
  onClick
}: {
  action: InnerNavAction;
  isLoading: boolean;
  onClick: () => void;
}) {
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 shadow-lg hover:shadow-xl",
    secondary: "bg-gray-600 text-white hover:bg-gray-700 shadow-lg hover:shadow-xl",
    outline: "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
    ghost: "text-gray-700 hover:bg-gray-100"
  };

  return (
    <Button
      variant={action.variant || "primary"}
      onClick={onClick}
      disabled={action.disabled || isLoading}
      className={cn(
        "h-10 px-4 transition-all duration-200",
        variants[action.variant || "primary"],
        isLoading && "opacity-75"
      )}
    >
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex items-center"
          >
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
            Loading...
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex items-center"
          >
            {action.icon && <span className="mr-2">{action.icon}</span>}
            {action.label}
          </motion.div>
        )}
      </AnimatePresence>
    </Button>
  );
}

// Pre-configured navigation components for common patterns
export function AppointmentNavigation({
  mode,
  appointmentId,
  patientName
}: {
  mode: "create" | "edit" | "view";
  appointmentId?: string;
  patientName?: string;
}) {
  const actions: InnerNavAction[] = [];

  if (mode === "create") {
    actions.push({
      label: "Save Appointment",
      variant: "primary",
      icon: <Plus className="h-4 w-4" />,
      onClick: () => {
        // Will be handled by form
      }
    });
  } else if (mode === "edit") {
    actions.push(
      {
        label: "View Details",
        variant: "outline",
        icon: <Eye className="h-4 w-4" />,
        href: `/clinic-admin/appointments/${appointmentId}`
      },
      {
        label: "Save Changes",
        variant: "primary",
        icon: <Edit className="h-4 w-4" />,
        onClick: () => {
          // Will be handled by form
        }
      }
    );
  } else if (mode === "view") {
    actions.push(
      {
        label: "Edit Appointment",
        variant: "primary",
        icon: <Edit className="h-4 w-4" />,
        href: `/clinic-admin/appointments/edit/${appointmentId}`
      },
      {
        label: "More Actions",
        variant: "outline",
        icon: <MoreHorizontal className="h-4 w-4" />,
        onClick: () => {
          // Open dropdown menu
        }
      }
    );
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Appointments", href: "/clinic-admin/appointments" }
  ];

  if (mode === "create") {
    breadcrumbs.push({ label: "New Appointment" });
  } else if (appointmentId) {
    breadcrumbs.push({ label: `Appointment ${appointmentId.slice(0, 8)}` });
    if (mode === "edit") {
      breadcrumbs.push({ label: "Edit" });
    }
  }

  return (
    <InnerNavigation
      title={
        mode === "create"
          ? "Create New Appointment"
          : mode === "edit"
          ? `Edit Appointment${patientName ? ` for ${patientName}` : ""}`
          : `Appointment Details${patientName ? ` - ${patientName}` : ""}`
      }
      description={
        mode === "create"
          ? "Schedule a new appointment for a patient"
          : mode === "edit"
          ? "Update appointment details and schedule"
          : "View appointment information and history"
      }
      backPath="/clinic-admin/appointments"
      actions={actions}
      breadcrumbs={breadcrumbs}
    />
  );
}

export function PatientNavigation({
  mode,
  patientId,
  patientName
}: {
  mode: "create" | "edit" | "view";
  patientId?: string;
  patientName?: string;
}) {
  const actions: InnerNavAction[] = [];

  if (mode === "create") {
    actions.push({
      label: "Register Patient",
      variant: "primary",
      icon: <Plus className="h-4 w-4" />,
      onClick: () => {
        // Will be handled by form
      }
    });
  } else if (mode === "edit") {
    actions.push(
      {
        label: "View Profile",
        variant: "outline",
        icon: <Eye className="h-4 w-4" />,
        href: `/clinic-admin/patients/details/${patientId}`
      },
      {
        label: "Save Changes",
        variant: "primary",
        icon: <Edit className="h-4 w-4" />,
        onClick: () => {
          // Will be handled by form
        }
      }
    );
  } else if (mode === "view") {
    actions.push(
      {
        label: "Edit Patient",
        variant: "primary",
        icon: <Edit className="h-4 w-4" />,
        href: `/clinic-admin/patients/edit/${patientId}`
      },
      {
        label: "New Appointment",
        variant: "outline",
        icon: <Plus className="h-4 w-4" />,
        href: `/clinic-admin/appointments/new?patientId=${patientId}`
      }
    );
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Patients", href: "/clinic-admin/patients" }
  ];

  if (mode === "create") {
    breadcrumbs.push({ label: "New Patient" });
  } else if (patientId) {
    breadcrumbs.push({ label: patientName || `Patient ${patientId.slice(0, 8)}` });
    if (mode === "edit") {
      breadcrumbs.push({ label: "Edit" });
    }
  }

  return (
    <InnerNavigation
      title={
        mode === "create"
          ? "Register New Patient"
          : mode === "edit"
          ? `Edit Patient${patientName ? ` - ${patientName}` : ""}`
          : patientName || "Patient Details"
      }
      description={
        mode === "create"
          ? "Add a new patient to the clinic registry"
          : mode === "edit"
          ? "Update patient information and medical records"
          : "Comprehensive patient information and medical history"
      }
      backPath="/clinic-admin/patients"
      actions={actions}
      breadcrumbs={breadcrumbs}
    />
  );
}

export function StaffNavigation({
  mode,
  staffId,
  staffName
}: {
  mode: "create" | "edit" | "view";
  staffId?: string;
  staffName?: string;
}) {
  const actions: InnerNavAction[] = [];

  if (mode === "create") {
    actions.push({
      label: "Add Staff Member",
      variant: "primary",
      icon: <Plus className="h-4 w-4" />,
      onClick: () => {
        // Will be handled by form
      }
    });
  } else if (mode === "edit") {
    actions.push(
      {
        label: "View Profile",
        variant: "outline",
        icon: <Eye className="h-4 w-4" />,
        href: `/clinic-admin/staff/profile/${staffId}`
      },
      {
        label: "Save Changes",
        variant: "primary",
        icon: <Edit className="h-4 w-4" />,
        onClick: () => {
          // Will be handled by form
        }
      }
    );
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Staff", href: "/clinic-admin/staff" }
  ];

  if (mode === "create") {
    breadcrumbs.push({ label: "New Staff Member" });
  } else if (staffId) {
    breadcrumbs.push({ label: staffName || `Staff ${staffId.slice(0, 8)}` });
    if (mode === "edit") {
      breadcrumbs.push({ label: "Edit" });
    }
  }

  return (
    <InnerNavigation
      title={
        mode === "create"
          ? "Add New Staff Member"
          : mode === "edit"
          ? `Edit Staff${staffName ? ` - ${staffName}` : ""}`
          : staffName || "Staff Details"
      }
      description={
        mode === "create"
          ? "Add a new team member to the clinic"
          : mode === "edit"
          ? "Update staff member information and permissions"
          : "Staff member profile and information"
      }
      backPath="/clinic-admin/staff"
      actions={actions}
      breadcrumbs={breadcrumbs}
    />
  );
}