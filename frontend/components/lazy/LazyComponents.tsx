"use client";

import dynamic from "next/dynamic";
import { ComponentType, Suspense } from "react";
import { 
  DashboardSkeleton, 
  AppointmentsSkeleton, 
  PatientsSkeleton, 
  StaffSkeleton, 
  InventorySkeleton,
  FormSkeleton,
  CardSkeleton
} from "@/components/ui/skeleton-loader";

// Lazy load major page components with appropriate loading states
export const LazyDashboard = dynamic(
  () => import("@/app/(dashboard)/clinic-admin/page"),
  {
    loading: () => <DashboardSkeleton />,
    ssr: false
  }
);

export const LazyAppointments = dynamic(
  () => import("@/app/(dashboard)/clinic-admin/appointments/page"),
  {
    loading: () => <AppointmentsSkeleton />,
    ssr: false
  }
);

export const LazyPatients = dynamic(
  () => import("@/app/(dashboard)/clinic-admin/patients/page"),
  {
    loading: () => <PatientsSkeleton />,
    ssr: false
  }
);

export const LazyStaff = dynamic(
  () => import("@/app/(dashboard)/clinic-admin/staff/page"),
  {
    loading: () => <StaffSkeleton />,
    ssr: false
  }
);

export const LazyInventory = dynamic(
  () => import("@/app/(dashboard)/clinic-admin/inventory/page"),
  {
    loading: () => <InventorySkeleton />,
    ssr: false
  }
);

// Lazy load form components
export const LazyPatientForm = dynamic(
  () => import("@/app/(dashboard)/clinic-admin/patients/new/page"),
  {
    loading: () => <FormSkeleton />,
    ssr: false
  }
);

export const LazyStaffForm = dynamic(
  () => import("@/app/(dashboard)/clinic-admin/staff/new/page"),
  {
    loading: () => <FormSkeleton />,
    ssr: false
  }
);

export const LazyAppointmentForm = dynamic(
  () => import("@/components/appointments/AppointmentForm"),
  {
    loading: () => <FormSkeleton />,
    ssr: false
  }
);

// Lazy load complex components
export const LazyCalendar = dynamic(
  () => import("@/components/calendar/Calendar"),
  {
    loading: () => (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="animate-pulse space-y-4">
          <div className="flex justify-between items-center">
            <div className="h-8 bg-gray-200 rounded w-48"></div>
            <div className="flex space-x-2">
              <div className="h-8 w-16 bg-gray-200 rounded"></div>
              <div className="h-8 w-16 bg-gray-200 rounded"></div>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 42 }).map((_, i) => (
              <div key={i} className="h-20 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    ),
    ssr: false
  }
);

export const LazyDataTable = dynamic(
  () => import("@/components/ui/data-table"),
  {
    loading: () => (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 bg-gray-200 rounded"></div>
            ))}
          </div>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="grid grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, j) => (
                <div key={j} className="h-12 bg-gray-100 rounded"></div>
              ))}
            </div>
          ))}
        </div>
      </div>
    ),
    ssr: false
  }
);

// Lazy load chart components
export const LazyCharts = dynamic(
  () => import("@/components/charts/Charts"),
  {
    loading: () => (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-32"></div>
          <div className="h-64 bg-gray-100 rounded"></div>
        </div>
      </div>
    ),
    ssr: false
  }
);

// Lazy load modal components
export const LazyAppointmentModal = dynamic(
  () => import("@/components/modals/AppointmentModal"),
  {
    loading: () => <div className="flex items-center justify-center p-8">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>,
    ssr: false
  }
);

export const LazyPatientModal = dynamic(
  () => import("@/components/modals/PatientModal"),
  {
    loading: () => <div className="flex items-center justify-center p-8">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>,
    ssr: false
  }
);

// Utility function to create lazy component with custom loading
export function createLazyComponent<T extends ComponentType<any>>(
  importFunc: () => Promise<{ default: T }>,
  LoadingComponent: ComponentType = () => <CardSkeleton />
) {
  return dynamic(importFunc, {
    loading: LoadingComponent,
    ssr: false
  });
}

// HOC for wrapping components with Suspense
export function withSuspense<P extends object>(
  Component: ComponentType<P>,
  LoadingComponent: ComponentType = () => <CardSkeleton />
) {
  return function SuspenseWrapper(props: P) {
    return (
      <Suspense fallback={<LoadingComponent />}>
        <Component {...props} />
      </Suspense>
    );
  };
}

// Preload utilities for better UX
export const preloadComponents = {
  dashboard: () => import("@/app/(dashboard)/clinic-admin/page"),
  appointments: () => import("@/app/(dashboard)/clinic-admin/appointments/page"),
  patients: () => import("@/app/(dashboard)/clinic-admin/patients/page"),
  staff: () => import("@/app/(dashboard)/clinic-admin/staff/page"),
  inventory: () => import("@/app/(dashboard)/clinic-admin/inventory/page")
};

// Hook to preload components on hover or focus
export function usePreloadComponent(componentKey: keyof typeof preloadComponents) {
  const preload = () => {
    if (preloadComponents[componentKey]) {
      preloadComponents[componentKey]();
    }
  };

  return { preload };
}