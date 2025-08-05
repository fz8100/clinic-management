// Staff Dashboard Hook - Optimized API calls and state management

import { useMemo } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { selectCurrentUser } from '@/store/slices/authSlice';
import { useGetAppointmentsQuery } from '@/store/api/appointmentsApi';
import { useGetPatientsQuery } from '@/store/api/patientsApi';
import type { DashboardStats, DashboardAppointment, DashboardMetrics } from '../types';

export const useStaffDashboard = () => {
  const user = useAppSelector(selectCurrentUser);

  // Optimized API calls with proper error handling
  const {
    data: appointmentsData,
    isLoading: isLoadingAppointments,
    error: appointmentsError,
    refetch: refetchAppointments
  } = useGetAppointmentsQuery(
    user?.userId ? { staffId: user.userId } : undefined,
    {
      skip: !user?.userId,
      pollingInterval: 30000, // Poll every 30 seconds for real-time updates
      refetchOnFocus: true,
      refetchOnReconnect: true,
    }
  );

  const {
    data: patientsData,
    isLoading: isLoadingPatients,
    error: patientsError
  } = useGetPatientsQuery(
    user?.clinicId ? { clinicId: user.clinicId } : undefined,
    {
      skip: !user?.clinicId,
      refetchOnMount: false, // Only fetch once unless specifically needed
    }
  );

  // Memoized calculations for performance
  const dashboardData = useMemo(() => {
    if (!appointmentsData?.appointments) {
      return {
        stats: null,
        appointments: {
          today: [],
          upcoming: [],
        },
        metrics: null,
        isLoading: isLoadingAppointments || isLoadingPatients,
        error: appointmentsError || patientsError,
      };
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Filter appointments by time periods
    const todayAppointments = appointmentsData.appointments.filter(
      (apt) => {
        const aptDate = new Date(apt.appointmentDate);
        return aptDate >= today && aptDate < tomorrow;
      }
    );

    const upcomingAppointments = appointmentsData.appointments
      .filter((apt) => {
        const aptDate = new Date(apt.appointmentDate);
        return aptDate >= tomorrow && apt.status !== 'cancelled';
      })
      .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())
      .slice(0, 5);

    // Calculate weekly metrics
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);

    const weeklyAppointments = appointmentsData.appointments.filter((apt) => {
      const aptDate = new Date(apt.appointmentDate);
      return aptDate >= startOfWeek && aptDate <= endOfWeek;
    });

    const assignedAppointments = weeklyAppointments.filter(
      (apt) => apt.status !== 'cancelled'
    );

    const acceptedAppointments = weeklyAppointments.filter(
      (apt) => ['confirmed', 'completed', 'in-progress'].includes(apt.status)
    );

    const completionRate = assignedAppointments.length > 0
      ? Math.round((acceptedAppointments.length / assignedAppointments.length) * 100)
      : 0;

    // Find next appointment
    const nextAppointment = appointmentsData.appointments
      .filter((apt) => new Date(apt.appointmentDate) > now && apt.status === 'scheduled')
      .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())[0];

    const completedToday = todayAppointments.filter((apt) => apt.status === 'completed').length;
    const pendingToday = todayAppointments.filter((apt) => apt.status === 'scheduled').length;

    // Dashboard stats
    const stats: DashboardStats = {
      todayAppointments: todayAppointments.length,
      weeklyAppointments: assignedAppointments.length,
      completionRate,
      pendingToday,
      completedToday,
      nextAppointmentTime: nextAppointment
        ? new Date(nextAppointment.appointmentDate).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : undefined,
      nextAppointmentDate: nextAppointment
        ? new Date(nextAppointment.appointmentDate).toDateString() === today.toDateString()
          ? 'Today'
          : new Date(nextAppointment.appointmentDate).toLocaleDateString()
        : undefined,
    };

    // Dashboard metrics
    const metrics: DashboardMetrics = {
      appointments: {
        total: appointmentsData.appointments.length,
        today: todayAppointments.length,
        thisWeek: weeklyAppointments.length,
        completed: appointmentsData.appointments.filter((apt) => apt.status === 'completed').length,
        pending: appointmentsData.appointments.filter((apt) => apt.status === 'scheduled').length,
        cancelled: appointmentsData.appointments.filter((apt) => apt.status === 'cancelled').length,
      },
      patients: {
        total: patientsData?.patients?.length || 0,
        active: patientsData?.patients?.filter((p) => p.status === 'active').length || 0,
        newThisMonth: patientsData?.patients?.filter((p) => {
          const createdDate = new Date(p.createdAt);
          return createdDate.getMonth() === now.getMonth() && 
                 createdDate.getFullYear() === now.getFullYear();
        }).length || 0,
      },
      performance: {
        completionRate,
        averageSessionTime: 30, // This would come from analytics
        patientSatisfaction: 4.8, // This would come from feedback system
      },
    };

    return {
      stats,
      appointments: {
        today: todayAppointments,
        upcoming: upcomingAppointments,
      },
      metrics,
      isLoading: false,
      error: null,
    };
  }, [
    appointmentsData,
    patientsData,
    isLoadingAppointments,
    isLoadingPatients,
    appointmentsError,
    patientsError,
  ]);

  // Refetch functions
  const refetchAll = () => {
    refetchAppointments();
  };

  return {
    ...dashboardData,
    refetch: refetchAll,
    user,
  };
};