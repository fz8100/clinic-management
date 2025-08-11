import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector, useAppDispatch } from '@/hooks/redux';
import { selectUserRole, selectUserClinic } from '@/store/slices/authSlice';
import { staffApi } from '@/store/api/staffApi';
import { appointmentsApi } from '@/store/api/appointmentsApi';
import { patientsApi } from '@/store/api/patientsApi';

// Route prefetching map based on user role
const ROLE_PREFETCH_ROUTES = {
  super_admin: ['/staff', '/appointments', '/patients', '/inventory', '/invoices'],
  clinic_admin: ['/staff', '/appointments', '/patients', '/inventory', '/invoices'],
  staff: ['/appointments', '/patients', '/availability'],
  patient: ['/appointments', '/profile']
} as const;

// Data prefetching map based on user role
const ROLE_PREFETCH_DATA = {
  super_admin: ['staff', 'appointments', 'patients'],
  clinic_admin: ['staff', 'appointments', 'patients'],
  staff: ['appointments', 'patients'],
  patient: ['appointments']
} as const;

export const useSmartPrefetch = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const userRole = useAppSelector(selectUserRole);
  const clinicId = useAppSelector(selectUserClinic);

  useEffect(() => {
    // Intelligent prefetching - only for critical data after navigation is complete
    if (!userRole || !clinicId) return;
    
    // Delay prefetching to not interfere with navigation
    const prefetchTimer = setTimeout(() => {

    // Prefetch routes for the user's role
    const routesToPrefetch = ROLE_PREFETCH_ROUTES[userRole as keyof typeof ROLE_PREFETCH_ROUTES];
    if (routesToPrefetch) {
      routesToPrefetch.forEach(route => {
        router.prefetch(route);
      });
    }

    // Prefetch data for the user's role
    const dataToPrefetch = ROLE_PREFETCH_DATA[userRole as keyof typeof ROLE_PREFETCH_DATA];
    if (dataToPrefetch) {
      dataToPrefetch.forEach(dataType => {
        switch (dataType) {
          case 'staff':
            // Prefetch staff data for admins
            if (['super_admin', 'clinic_admin'].includes(userRole)) {
              dispatch(staffApi.util.prefetch('getStaff', {
                clinicId,
                limit: 10,
                page: 1
              }, { force: false }));
            }
            break;
          
          case 'appointments':
            // Prefetch appointments for all roles
            const appointmentParams = userRole === 'patient' 
              ? { clinicId, currentUserOnly: true, limit: 5 }
              : { clinicId, limit: 10 };
            
            dispatch(appointmentsApi.util.prefetch('getAppointments', appointmentParams, { force: false }));
            break;
          
          case 'patients':
            // Prefetch patients for staff and admins
            if (['super_admin', 'clinic_admin', 'staff'].includes(userRole)) {
              dispatch(patientsApi.util.prefetch('getPatients', {
                clinicId,
                limit: userRole === 'staff' ? 5 : 10
              }, { force: false }));
            }
            break;
        }
      });
    }
    }, 2000); // Wait 2 seconds after page load before prefetching
    
    return () => clearTimeout(prefetchTimer);
  }, [userRole, clinicId, router, dispatch]);
};

export const useIntelligentCaching = () => {
  const userRole = useAppSelector(selectUserRole);
  
  const getCacheConfig = (dataType: string) => {
    const isAdmin = ['super_admin', 'clinic_admin'].includes(userRole || '');
    
    switch (dataType) {
      case 'staff':
        return {
          staleTime: isAdmin ? 2 * 60 * 1000 : 10 * 60 * 1000, // 2min admin, 10min others
          cacheTime: isAdmin ? 10 * 60 * 1000 : 30 * 60 * 1000, // 10min admin, 30min others
          refetchOnWindowFocus: isAdmin,
        };
      
      case 'appointments':
        return {
          staleTime: 1 * 60 * 1000, // 1min for real-time updates
          cacheTime: 5 * 60 * 1000, // 5min cache
          refetchOnWindowFocus: true,
        };
      
      case 'patients':
        return {
          staleTime: isAdmin ? 3 * 60 * 1000 : 15 * 60 * 1000, // 3min admin, 15min others
          cacheTime: isAdmin ? 15 * 60 * 1000 : 60 * 60 * 1000, // 15min admin, 1h others
          refetchOnWindowFocus: isAdmin,
        };
      
      default:
        return {
          staleTime: 5 * 60 * 1000,
          cacheTime: 30 * 60 * 1000,
          refetchOnWindowFocus: false,
        };
    }
  };

  return { getCacheConfig };
};