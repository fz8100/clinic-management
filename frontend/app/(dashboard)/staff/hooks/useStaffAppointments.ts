// Staff Appointments Hook - Optimized appointment management

import { useMemo, useState, useCallback } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { selectCurrentUser } from '@/store/slices/authSlice';
import { useGetAppointmentsQuery, useUpdateAppointmentMutation } from '@/store/api/appointmentsApi';
import { useGetPatientsQuery } from '@/store/api/patientsApi';
import { useToast } from '@/hooks/useToast';
import type { AppointmentFilters, AppointmentStats, AppointmentWithPatient } from '../types';

export type AppointmentFilterType = 'all' | 'today' | 'upcoming' | 'past' | 'completed' | 'pending' | 'cancelled';

export const useStaffAppointments = () => {
  const user = useAppSelector(selectCurrentUser);
  const { toast } = useToast();
  
  const [filters, setFilters] = useState<AppointmentFilters & { type: AppointmentFilterType }>({
    type: 'all',
    searchTerm: '',
    status: [],
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // API calls
  const {
    data: appointmentsData,
    isLoading: isLoadingAppointments,
    error: appointmentsError,
    refetch: refetchAppointments,
  } = useGetAppointmentsQuery(
    user?.userId ? { staffId: user.userId } : undefined,
    {
      skip: !user?.userId,
      pollingInterval: 60000, // Poll every minute for updates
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

  const [updateAppointment, { isLoading: isUpdating }] = useUpdateAppointmentMutation();

  // Create patient map for quick lookup
  const patientsMap = useMemo(() => {
    const map = new Map();
    if (patientsData?.patients) {
      patientsData.patients.forEach((patient) => {
        map.set(patient.patientId, patient);
      });
    }
    return map;
  }, [patientsData]);

  // Filter appointments by type (time-based filtering)
  const filteredByType = useMemo(() => {
    if (!appointmentsData?.appointments) return [];

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let filtered = [...appointmentsData.appointments];

    switch (filters.type) {
      case 'today':
        filtered = appointmentsData.appointments.filter((apt) => {
          const aptDate = new Date(apt.appointmentDate);
          return aptDate >= today && aptDate < tomorrow;
        });
        break;
      case 'upcoming':
        filtered = appointmentsData.appointments.filter(
          (apt) => new Date(apt.appointmentDate) >= now && apt.status !== 'cancelled'
        );
        break;
      case 'past':
        filtered = appointmentsData.appointments.filter(
          (apt) => new Date(apt.appointmentDate) < now
        );
        break;
      case 'completed':
        filtered = appointmentsData.appointments.filter(
          (apt) => apt.status === 'completed'
        );
        break;
      case 'pending':
        filtered = appointmentsData.appointments.filter(
          (apt) => ['scheduled', 'confirmed'].includes(apt.status)
        );
        break;
      case 'cancelled':
        filtered = appointmentsData.appointments.filter(
          (apt) => apt.status === 'cancelled'
        );
        break;
      default:
        break;
    }

    return filtered.sort(
      (a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime()
    );
  }, [appointmentsData, filters.type]);

  // Apply search and status filters
  const filteredAppointments = useMemo(() => {
    let filtered = [...filteredByType];

    // Search filter
    if (filters.searchTerm?.trim()) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter((appointment) => {
        const patient = patientsMap.get(appointment.patientId);
        const patientName = patient ? `${patient.firstName} ${patient.lastName}` : '';

        return (
          patientName.toLowerCase().includes(searchLower) ||
          appointment.type.toLowerCase().includes(searchLower) ||
          appointment.status.toLowerCase().includes(searchLower) ||
          appointment.notes?.toLowerCase().includes(searchLower) ||
          appointment.patientId.includes(filters.searchTerm)
        );
      });
    }

    // Status filter
    if (filters.status && filters.status.length > 0) {
      filtered = filtered.filter((apt) => filters.status!.includes(apt.status));
    }

    return filtered;
  }, [filteredByType, filters.searchTerm, filters.status, patientsMap]);

  // Enhanced appointments with patient data
  const appointmentsWithPatients = useMemo((): AppointmentWithPatient[] => {
    return filteredAppointments.map((appointment) => {
      const patient = patientsMap.get(appointment.patientId);
      return {
        ...appointment,
        patientName: patient ? `${patient.firstName} ${patient.lastName}` : undefined,
        patientEmail: patient?.email,
        patientPhone: patient?.phoneNumber,
      };
    });
  }, [filteredAppointments, patientsMap]);

  // Pagination
  const totalPages = Math.ceil(appointmentsWithPatients.length / itemsPerPage);
  const paginatedAppointments = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return appointmentsWithPatients.slice(start, start + itemsPerPage);
  }, [appointmentsWithPatients, currentPage]);

  // Statistics
  const stats = useMemo((): AppointmentStats => {
    if (!appointmentsData?.appointments) {
      return {
        total: 0,
        completed: 0,
        upcoming: 0,
        cancelled: 0,
        completionRate: 0,
      };
    }

    const now = new Date();
    const appointments = appointmentsData.appointments;

    const total = appointments.length;
    const completed = appointments.filter((apt) => apt.status === 'completed').length;
    const upcoming = appointments.filter(
      (apt) => new Date(apt.appointmentDate) >= now && apt.status !== 'cancelled'
    ).length;
    const cancelled = appointments.filter((apt) => apt.status === 'cancelled').length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      total,
      completed,
      upcoming,
      cancelled,
      completionRate,
    };
  }, [appointmentsData]);

  // Appointment actions
  const handleAcceptAppointment = useCallback(async (appointmentId: string) => {
    try {
      await updateAppointment({
        appointmentId,
        data: { status: 'confirmed' },
      }).unwrap();
      toast.success('Appointment accepted successfully');
      refetchAppointments();
    } catch (error) {
      console.error('Failed to accept appointment:', error);
      toast.error('Failed to accept appointment');
    }
  }, [updateAppointment, toast, refetchAppointments]);

  const handleDeclineAppointment = useCallback(async (appointmentId: string, reason?: string) => {
    try {
      await updateAppointment({
        appointmentId,
        data: { 
          status: 'cancelled',
          notes: reason ? `Declined by staff: ${reason}` : 'Declined by staff',
        },
      }).unwrap();
      toast.success('Appointment declined successfully');
      refetchAppointments();
    } catch (error) {
      console.error('Failed to decline appointment:', error);
      toast.error('Failed to decline appointment');
    }
  }, [updateAppointment, toast, refetchAppointments]);

  const handleCompleteAppointment = useCallback(async (
    appointmentId: string,
    completionData: {
      notes?: string;
      diagnosis?: string;
      medications?: string;
      followUpRequired?: boolean;
    }
  ) => {
    try {
      await updateAppointment({
        appointmentId,
        data: {
          status: 'completed',
          completedAt: new Date().toISOString(),
          ...completionData,
        },
      }).unwrap();
      toast.success('Appointment completed successfully');
      refetchAppointments();
    } catch (error) {
      console.error('Failed to complete appointment:', error);
      toast.error('Failed to complete appointment');
    }
  }, [updateAppointment, toast, refetchAppointments]);

  // Filter functions
  const updateFilters = useCallback((newFilters: Partial<typeof filters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    setCurrentPage(1); // Reset to first page when filters change
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({
      type: 'all',
      searchTerm: '',
      status: [],
    });
    setCurrentPage(1);
  }, []);

  // Pagination functions
  const goToPage = useCallback((page: number) => {
    setCurrentPage(Math.max(1, Math.min(totalPages, page)));
  }, [totalPages]);

  const nextPage = useCallback(() => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  }, [currentPage, totalPages]);

  const prevPage = useCallback(() => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  }, [currentPage]);

  // Utility functions
  const getPatientName = useCallback((patientId: string) => {
    const patient = patientsMap.get(patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : `Patient ${patientId.slice(-8)}`;
  }, [patientsMap]);

  const getStatusColor = useCallback((status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-success-100 text-success-700 border-success-200';
      case 'confirmed':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'in-progress':
        return 'bg-medical-100 text-medical-700 border-medical-200';
      case 'cancelled':
        return 'bg-error-100 text-error-700 border-error-200';
      case 'no-show':
        return 'bg-gray-100 text-gray-700 border-gray-200';
      default:
        return 'bg-warning-100 text-warning-700 border-warning-200';
    }
  }, []);

  const isLoading = isLoadingAppointments || isLoadingPatients;
  const error = appointmentsError || patientsError;

  return {
    // Data
    appointments: paginatedAppointments,
    allAppointments: appointmentsWithPatients,
    stats,
    filters,
    
    // Pagination
    currentPage,
    totalPages,
    itemsPerPage,
    totalItems: appointmentsWithPatients.length,
    
    // Loading and error states
    isLoading,
    isUpdating,
    error,
    
    // Actions
    handleAcceptAppointment,
    handleDeclineAppointment,
    handleCompleteAppointment,
    refetch: refetchAppointments,
    
    // Filter functions
    updateFilters,
    resetFilters,
    
    // Pagination functions
    goToPage,
    nextPage,
    prevPage,
    
    // Utility functions
    getPatientName,
    getStatusColor,
  };
};