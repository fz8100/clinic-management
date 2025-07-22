import { staffAvailabilityApi } from './api/staffAvailabilityApi';
import { appointmentsApi } from './api/appointmentsApi';
import { patientsApi } from './api/patientsApi';
import { usersApi } from './api/usersApi';
import type { AppStore } from './index';

/**
 * Hydration utilities for RTK Query cache
 * These functions help pre-populate the cache with server data
 * for better SSR performance and user experience
 */

export interface HydrationData {
  dailyOverview?: any;
  appointments?: any;
  patients?: any;
  staff?: any;
}

/**
 * Hydrate the RTK Query cache with server data
 * Call this in your page components or app initialization
 */
export function hydrateStaffData(store: AppStore, clinicId: string, date: string, data: any) {
  // Hydrate daily overview
  if (data.dailyOverview) {
    store.dispatch(
      staffAvailabilityApi.util.upsertQueryData(
        'getDailyOverview',
        { clinicId, date },
        data.dailyOverview
      )
    );
  }

  // Hydrate staff availability
  if (data.staffAvailability) {
    store.dispatch(
      staffAvailabilityApi.util.upsertQueryData(
        'getStaffAvailability',
        { clinicId, date },
        data.staffAvailability
      )
    );
  }
}

/**
 * Prefetch critical data for a clinic admin dashboard
 * This reduces the number of requests on page load
 */
export async function prefetchDashboardData(store: AppStore, clinicId: string) {
  const today = new Date().toISOString().split('T')[0];
  
  // Prefetch multiple queries in parallel
  await Promise.all([
    // Staff data
    store.dispatch(staffAvailabilityApi.endpoints.getDailyOverview.initiate({ 
      clinicId, 
      date: today 
    })),
    
    // Today's appointments
    store.dispatch(appointmentsApi.endpoints.getAppointments.initiate({ 
      clinicId 
    })),
    
    // Patient data
    store.dispatch(patientsApi.endpoints.getPatients.initiate({ 
      clinicId 
    })),
    
    // Staff members
    store.dispatch(usersApi.endpoints.getClinicUsers.initiate({ 
      clinicId 
    })),
  ]);
}

/**
 * Selective cache invalidation - smarter than invalidating everything
 */
export function invalidateRelatedData(store: AppStore, type: 'staff' | 'appointment' | 'patient', ids?: string[]) {
  switch (type) {
    case 'staff':
      // Only invalidate staff-related queries
      store.dispatch(staffAvailabilityApi.util.invalidateTags(['StaffAvailability']));
      if (ids) {
        ids.forEach(staffId => {
          store.dispatch(
            staffAvailabilityApi.util.invalidateTags([{ type: 'StaffAvailability', id: staffId }])
          );
        });
      }
      break;
      
    case 'appointment':
      // Invalidate appointments and available slots
      store.dispatch(appointmentsApi.util.invalidateTags(['Appointment']));
      store.dispatch(staffAvailabilityApi.util.invalidateTags(['AvailableSlots']));
      break;
      
    case 'patient':
      // Only invalidate patient-related queries
      store.dispatch(patientsApi.util.invalidateTags(['Patient']));
      break;
  }
}

/**
 * Background sync - periodically refresh critical data
 */
export function setupBackgroundSync(store: AppStore, clinicId: string) {
  const today = new Date().toISOString().split('T')[0];
  
  // Refresh daily overview every 5 minutes
  setInterval(() => {
    store.dispatch(
      staffAvailabilityApi.endpoints.getDailyOverview.initiate(
        { clinicId, date: today },
        { forceRefetch: true }
      )
    );
  }, 5 * 60 * 1000); // 5 minutes

  // Refresh available slots every 2 minutes (more critical for booking)
  setInterval(() => {
    // Get active queries and refresh them
    const state = store.getState();
    const availableSlotQueries = staffAvailabilityApi.endpoints.getAvailableSlots.select({
      staffId: '', // This would need to be dynamic based on active queries
      date: today
    })(state);
    
    if (availableSlotQueries.data) {
      store.dispatch(
        staffAvailabilityApi.endpoints.getAvailableSlots.initiate(
          { staffId: '', date: today }, // Dynamic values needed
          { forceRefetch: true }
        )
      );
    }
  }, 2 * 60 * 1000); // 2 minutes
}

/**
 * Smart cache warming - preload likely-needed data
 */
export function warmCache(store: AppStore, clinicId: string, currentStaffId?: string) {
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  
  // Warm cache with tomorrow's data (likely to be needed)
  store.dispatch(
    staffAvailabilityApi.endpoints.getDailyOverview.initiate({
      clinicId,
      date: tomorrow
    })
  );
  
  // If we know the current staff member, warm their weekly schedule
  if (currentStaffId) {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    store.dispatch(
      staffAvailabilityApi.endpoints.getStaffAvailability.initiate({
        staffId: currentStaffId,
        startDate: weekStart.toISOString().split('T')[0],
        endDate: weekEnd.toISOString().split('T')[0]
      })
    );
  }
}