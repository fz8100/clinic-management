// Staff Patients Hook - Optimized patient data management

import { useMemo, useState, useCallback } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { selectCurrentUser } from '@/store/slices/authSlice';
import { useGetAppointmentsQuery } from '@/store/api/appointmentsApi';
import { useGetPatientsQuery } from '@/store/api/patientsApi';
import type { PatientOverview, PatientFilters, PatientStats, PatientSearchResult } from '../types';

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
      refetchOnMount: false,
    }
  );

  // Memoized relevant patients (only those with appointments with this staff)
  const relevantPatients = useMemo(() => {
    if (!appointmentsData?.appointments || !patientsData?.patients) return [];

    // Get unique patient IDs from staff's appointments
    const staffPatientIds = new Set(
      appointmentsData.appointments.map((apt) => apt.patientId)
    );

    // Filter patients to only include those with appointments with this staff member
    return patientsData.patients.filter((patient) =>
      staffPatientIds.has(patient.patientId)
    );
  }, [appointmentsData, patientsData]);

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
      const now = new Date();
      filtered = filtered.filter((patient) => {
        const hasUpcoming = appointmentsData?.appointments?.some(
          (apt) =>
            apt.patientId === patient.patientId &&
            new Date(apt.appointmentDate) > now &&
            apt.status !== 'cancelled'
        );
        return filters.hasUpcomingAppointments ? hasUpcoming : !hasUpcoming;
      });
    }

    // Status filter
    if (filters.appointmentStatus && filters.appointmentStatus.length > 0) {
      filtered = filtered.filter((patient) => {
        const patientAppointments = appointmentsData?.appointments?.filter(
          (apt) => apt.patientId === patient.patientId
        ) || [];
        return patientAppointments.some((apt) =>
          filters.appointmentStatus!.includes(apt.status)
        );
      });
    }

    return filtered;
  }, [relevantPatients, filters, appointmentsData]);

  // Memoized patient search results with additional data
  const patientSearchResults = useMemo((): PatientSearchResult[] => {
    return filteredPatients.map((patient) => {
      const patientAppointments = appointmentsData?.appointments?.filter(
        (apt) => apt.patientId === patient.patientId
      ) || [];

      const completedAppointments = patientAppointments.filter(
        (apt) => apt.status === 'completed'
      );

      const lastVisit = completedAppointments
        .sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())[0];

      const nextAppointment = patientAppointments
        .filter((apt) => new Date(apt.appointmentDate) > new Date() && apt.status !== 'cancelled')
        .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())[0];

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
  }, [filteredPatients, appointmentsData]);

  // Memoized patient statistics
  const patientStats = useMemo((): PatientStats => {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const newPatientsThisMonth = relevantPatients.filter((patient) => {
      const createdDate = new Date(patient.createdAt);
      return createdDate >= thisMonth;
    }).length;

    const activePatients = relevantPatients.filter(
      (patient) => patient.status === 'active'
    ).length;

    const upcomingAppointments = appointmentsData?.appointments?.filter(
      (apt) =>
        new Date(apt.appointmentDate) > now &&
        apt.status !== 'cancelled' &&
        relevantPatients.some((p) => p.patientId === apt.patientId)
    ).length || 0;

    return {
      totalPatients: relevantPatients.length,
      newPatientsThisMonth,
      activePatients,
      upcomingAppointments,
    };
  }, [relevantPatients, appointmentsData]);

  // Helper functions
  const getPatientAppointments = useCallback((patientId: string) => {
    return appointmentsData?.appointments
      ?.filter((apt) => apt.patientId === patientId)
      .sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime()) || [];
  }, [appointmentsData]);

  const getNextAppointment = useCallback((patientId: string) => {
    const appointments = getPatientAppointments(patientId);
    return appointments.find(
      (apt) =>
        new Date(apt.appointmentDate) > new Date() && apt.status !== 'cancelled'
    );
  }, [getPatientAppointments]);

  const getLastAppointment = useCallback((patientId: string) => {
    const appointments = getPatientAppointments(patientId);
    return appointments.find(
      (apt) =>
        new Date(apt.appointmentDate) <= new Date() && apt.status === 'completed'
    );
  }, [getPatientAppointments]);

  // Filter update functions
  const updateFilters = useCallback((newFilters: Partial<PatientFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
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
    rawAppointments: appointmentsData?.appointments || [],
  };
};