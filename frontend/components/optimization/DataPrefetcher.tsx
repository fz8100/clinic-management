"use client";

import React, { useEffect } from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic, selectUserRole } from "@/store/slices/authSlice";

// Import RTK Query hooks for prefetching
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
import { useGetPatientsQuery } from "@/store/api/patientsApi";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetInventoryQuery } from "@/store/api/inventoryApi";

interface DataPrefetcherProps {
  children: React.ReactNode;
}

/**
 * Component that prefetches commonly used data based on user role and current route
 */
export default function DataPrefetcher({ children }: DataPrefetcherProps) {
  const clinicId = useAppSelector(selectUserClinic);
  const userRole = useAppSelector(selectUserRole);
  
  // Temporarily disable prefetching to improve navigation performance
  const shouldPrefetch = false; // clinicId && userRole && (userRole === 'clinic_admin' || userRole === 'super_admin');

  // Prefetch common data for admin users (silently in background)
  useGetClinicUsersQuery(
    { clinicId: clinicId || '' }, 
    { 
      skip: !shouldPrefetch,
      refetchOnMountOrArgChange: false,
      refetchOnReconnect: false
    }
  );

  useGetPatientsQuery(
    { 
      clinicId: clinicId || '', 
      limit: 50,
    }, 
    { 
      skip: !shouldPrefetch,
      refetchOnMountOrArgChange: false,
      refetchOnReconnect: false
    }
  );

  // Prefetch today's appointments
  const today = new Date();
  const startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
  const endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString();
  
  useGetAppointmentsQuery(
    {
      clinicId: clinicId || '',
      startDate,
      endDate
    }, 
    { 
      skip: !shouldPrefetch,
      refetchOnMountOrArgChange: false,
      refetchOnReconnect: false
    }
  );

  useGetInventoryQuery(
    {
      clinicId: clinicId || '',
      limit: 20
    }, 
    { 
      skip: !shouldPrefetch,
      refetchOnMountOrArgChange: false,
      refetchOnReconnect: false
    }
  );

  return <>{children}</>;
}

/**
 * Hook for prefetching data on user interaction (hover, focus)
 */
export function usePrefetchOnInteraction() {
  const prefetchForPage = React.useCallback((page: string) => {
    // Simple prefetching logic - could be enhanced with actual prefetch calls
    console.log(`Prefetching data for ${page} page`);
  }, []);

  return { prefetchForPage };
}

/**
 * Component that prefetches data when hovered
 */
interface PrefetchTriggerProps {
  page: string;
  children: React.ReactNode;
  disabled?: boolean;
}

export function PrefetchTrigger({ page, children, disabled = false }: PrefetchTriggerProps) {
  const { prefetchForPage } = usePrefetchOnInteraction();
  const [hasPrefetched, setHasPrefetched] = React.useState(false);

  const handleMouseEnter = React.useCallback(() => {
    if (disabled || hasPrefetched) return;
    
    prefetchForPage(page);
    setHasPrefetched(true);
  }, [disabled, hasPrefetched, page, prefetchForPage]);

  const handleFocus = React.useCallback(() => {
    if (disabled || hasPrefetched) return;
    
    prefetchForPage(page);
    setHasPrefetched(true);
  }, [disabled, hasPrefetched, page, prefetchForPage]);

  return (
    <div 
      onMouseEnter={handleMouseEnter}
      onFocus={handleFocus}
    >
      {children}
    </div>
  );
}

/**
 * Smart prefetching based on user navigation patterns
 */
export function useSmartPrefetch() {
  const [navigationHistory, setNavigationHistory] = React.useState<string[]>([]);
  const { prefetchForPage } = usePrefetchOnInteraction();

  // Track navigation history
  React.useEffect(() => {
    const handleRouteChange = () => {
      const currentPath = window.location.pathname;
      setNavigationHistory(prev => [...prev.slice(-4), currentPath]); // Keep last 5 paths
    };

    // Listen for navigation changes
    window.addEventListener('popstate', handleRouteChange);
    handleRouteChange(); // Initial call

    return () => window.removeEventListener('popstate', handleRouteChange);
  }, []);

  // Predict and prefetch likely next pages
  React.useEffect(() => {
    if (navigationHistory.length < 2) return;

    const currentPath = navigationHistory[navigationHistory.length - 1];
    
    // Simple prediction logic based on common navigation patterns
    if (currentPath.includes('/patients')) {
      // User looking at patients likely to view appointments or create new patient
      prefetchForPage('appointments');
    } else if (currentPath.includes('/appointments')) {
      // User looking at appointments likely to view patients
      prefetchForPage('patients');
    } else if (currentPath.includes('/staff')) {
      // User managing staff likely to check appointments
      prefetchForPage('appointments');
    }
    
  }, [navigationHistory, prefetchForPage]);

  return { navigationHistory };
}