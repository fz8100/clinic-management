// Staff Patients Hook - Optimized patient data management

import { useMemo, useState, useCallback } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { selectCurrentUser } from '@/store/slices/authSlice';
import { useGetAppointmentsQuery } from '@/store/api/appointmentsApi';
import { useGetPatientsQuery } from '@/store/api/patientsApi';
// Define types locally since they may not exist in '../types'
interface PatientFilters {
  searchTerm: string;
  appointmentStatus: string[];
  hasUpcomingAppointments?: boolean;
}

interface PatientStats {
  totalPatients: number;
  newPatientsThisMonth: number;
  activePatients: number;
  upcomingAppointments: number;
}

interface PatientSearchResult {
  patientId: string;
  name: string;
  email?: string;
  phone?: string;
  lastVisit?: string;
  nextAppointment?: string;
  totalVisits: number;
  status: 'active' | 'inactive';
}

export const useStaffPatients = () => {
  const user = useAppSelector(selectCurrentUser);
  const [filters, setFilters] = useState<PatientFilters>({
    searchTerm: '',
    appointmentStatus: [],
    hasUpcomingAppointments: undefined,
  });

  // Optimized API calls
  const {
    data: appointmentsData,
    isLoading: isLoadingAppointments,
    error: appointmentsError,
  } = useGetAppointmentsQuery(
    user?.userId ? { staffId: user.userId } : undefined,
    {
      skip: !user?.userId,
      refetchOnFocus: true,
    }
  );

  const {
    data: patientsData,
    isLoading: isLoadingPatients,
    error: patientsError,
  } = useGetPatientsQuery(
    user?.clinicId ? { clinicId: user.clinicId } : undefined,
    {
      skip: !user?.clinicId,
    }
  );

  // Memoized current date to avoid repeated Date creation
  const currentDate = useMemo(() => new Date(), []);

  // Memoized patient appointments map for better performance
  const patientAppointmentsMap = useMemo(() => {
    if (!appointmentsData?.appointments) return new Map();
    
    const map = new Map<string, any[]>();
    appointmentsData.appointments.forEach((apt: any) => {
      if (!map.has(apt.patientId)) {
        map.set(apt.patientId, []);
      }
      map.get(apt.patientId)!.push(apt);
    });
    
    return map;
  }, [appointmentsData?.appointments]);

  // Memoized staff patient IDs for better performance
  const staffPatientIds = useMemo(() => {
    if (!appointmentsData?.appointments) return new Set<string>();
    return new Set(appointmentsData.appointments.map((apt: any) => apt.patientId));
  }, [appointmentsData?.appointments]);

  // Memoized relevant patients (only those with appointments with this staff)
  const relevantPatients = useMemo(() => {
    if (!patientsData?.patients || staffPatientIds.size === 0) return [];

    // Filter patients to only include those with appointments with this staff member
    return patientsData.patients.filter((patient) =>
      staffPatientIds.has(patient.patientId)
    );
  }, [patientsData?.patients, staffPatientIds]);

  // Memoized filtered patients with search and filters
  const filteredPatients = useMemo(() => {
    let filtered = [...relevantPatients];

    // Search filter
    if (filters.searchTerm?.trim()) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (patient) =>
          `${patient.firstName} ${patient.lastName}`.toLowerCase().includes(searchLower) ||
          patient.email?.toLowerCase().includes(searchLower) ||
          patient.phoneNumber?.includes(filters.searchTerm) ||
          patient.patientId.toLowerCase().includes(searchLower)
      );
    }

    // Upcoming appointments filter
    if (filters.hasUpcomingAppointments !== undefined) {
      filtered = filtered.filter((patient) => {
        const patientAppointments = patientAppointmentsMap.get(patient.patientId) || [];
        const hasUpcoming = patientAppointments.some(
          (apt: any) =>
            new Date(apt.appointmentDate) > currentDate &&
            apt.status !== 'cancelled'
        );
        return filters.hasUpcomingAppointments ? hasUpcoming : !hasUpcoming;
      });
    }

    // Status filter
    if (filters.appointmentStatus && filters.appointmentStatus.length > 0) {
      filtered = filtered.filter((patient) => {
        const patientAppointments = patientAppointmentsMap.get(patient.patientId) || [];
        return patientAppointments.some((apt: any) =>
          filters.appointmentStatus!.includes(apt.status)
        );
      });
    }

    return filtered;
  }, [relevantPatients, filters, patientAppointmentsMap, currentDate]);

  // Memoized patient search results with additional data
  const patientSearchResults = useMemo((): PatientSearchResult[] => {
    return filteredPatients.map((patient) => {
      const patientAppointments = patientAppointmentsMap.get(patient.patientId) || [];

      const completedAppointments = patientAppointments.filter(
        (apt: any) => apt.status === 'completed'
      );

      const lastVisit = completedAppointments.length > 0
        ? completedAppointments.reduce((latest: any, apt: any) => 
            new Date(apt.appointmentDate) > new Date(latest.appointmentDate) ? apt : latest
          )
        : undefined;

      const upcomingAppointments = patientAppointments.filter(
        (apt: any) => new Date(apt.appointmentDate) > currentDate && apt.status !== 'cancelled'
      );
      
      const nextAppointment = upcomingAppointments.length > 0
        ? upcomingAppointments.reduce((earliest: any, apt: any) => 
            new Date(apt.appointmentDate) < new Date(earliest.appointmentDate) ? apt : earliest
          )
        : undefined;

      return {
        patientId: patient.patientId,
        name: `${patient.firstName} ${patient.lastName}`,
        email: patient.email,
        phone: patient.phoneNumber,
        lastVisit: lastVisit?.appointmentDate,
        nextAppointment: nextAppointment?.appointmentDate,
        totalVisits: patientAppointments.length,
        status: patient.status === 'active' ? 'active' : 'inactive',
      };
    });
  }, [filteredPatients, patientAppointmentsMap, currentDate]);

  // Memoized patient statistics
  const patientStats = useMemo((): PatientStats => {
    const thisMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);

    const newPatientsThisMonth = relevantPatients.filter((patient) => {
      return new Date(patient.createdAt) >= thisMonth;
    }).length;

    const activePatients = relevantPatients.filter(
      (patient) => patient.status === 'active'
    ).length;

    const upcomingAppointments = appointmentsData?.appointments?.filter(
      (apt: any) =>
        new Date(apt.appointmentDate) > currentDate &&
        apt.status !== 'cancelled' &&
        staffPatientIds.has(apt.patientId)
    ).length || 0;

    return {
      totalPatients: relevantPatients.length,
      newPatientsThisMonth,
      activePatients,
      upcomingAppointments,
    };
  }, [relevantPatients, appointmentsData?.appointments, currentDate, staffPatientIds]);

  // Memoized raw appointments array to prevent unnecessary re-renders
  const rawAppointments = useMemo(() => {
    return appointmentsData?.appointments || [];
  }, [appointmentsData?.appointments]);

  // Helper functions
  const getPatientAppointments = useCallback((patientId: string) => {
    const appointments = patientAppointmentsMap.get(patientId) || [];
    return [...appointments].sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime());
  }, [patientAppointmentsMap]);

  const getNextAppointment = useCallback((patientId: string) => {
    const appointments = patientAppointmentsMap.get(patientId) || [];
    const upcomingAppointments = appointments.filter(
      (apt: any) => new Date(apt.appointmentDate) > currentDate && apt.status !== 'cancelled'
    );
    return upcomingAppointments.length > 0
      ? upcomingAppointments.reduce((earliest: any, apt: any) => 
          new Date(apt.appointmentDate) < new Date(earliest.appointmentDate) ? apt : earliest
        )
      : undefined;
  }, [patientAppointmentsMap, currentDate]);

  const getLastAppointment = useCallback((patientId: string) => {
    const appointments = patientAppointmentsMap.get(patientId) || [];
    const completedAppointments = appointments.filter(
      (apt: any) => new Date(apt.appointmentDate) <= currentDate && apt.status === 'completed'
    );
    return completedAppointments.length > 0
      ? completedAppointments.reduce((latest: any, apt: any) => 
          new Date(apt.appointmentDate) > new Date(latest.appointmentDate) ? apt : latest
        )
      : undefined;
  }, [patientAppointmentsMap, currentDate]);

  // Filter update functions
  const updateFilters = useCallback((newFilters: Partial<PatientFilters>) => {
    setFilters((prev: PatientFilters) => ({ ...prev, ...newFilters }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({
      searchTerm: '',
      appointmentStatus: [],
      hasUpcomingAppointments: undefined,
    });
  }, []);

  const isLoading = isLoadingAppointments || isLoadingPatients;
  const error = appointmentsError || patientsError;

  return {
    // Data
    patients: patientSearchResults,
    stats: patientStats,
    filters,
    
    // Loading and error states
    isLoading,
    error,
    
    // Helper functions
    getPatientAppointments,
    getNextAppointment,
    getLastAppointment,
    
    // Filter functions
    updateFilters,
    resetFilters,
    
    // Raw data access if needed
    rawPatients: relevantPatients,
    rawAppointments,
  };
};