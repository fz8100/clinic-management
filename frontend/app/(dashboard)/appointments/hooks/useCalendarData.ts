import { useMemo } from "react";
import { useAppointmentEvents } from "./useAppointmentEvents";
import { useAvailabilityEvents } from "./useAvailabilityEvents";
import { useProcessedAppointments } from "./useProcessedAppointments";
import { useAuthStateReady } from "@/hooks/useAuthStateReady";
import { UseCalendarDataProps, CalendarEvent } from "../types";

export const useCalendarData = ({
  clinicId,
  dateRange,
  selectedStaff,
  currentView,
}: UseCalendarDataProps) => {
  // Get appointment events and staff data
  const {
    appointmentEvents,
    staffMembers,
    isLoadingAppointments,
    isLoadingStaff,
    appointmentsData,
  } = useAppointmentEvents({
    clinicId,
    dateRange,
    selectedStaff,
    currentView,
  });

  // Get availability events
  const { availabilityEvents, isLoadingAvailability } = useAvailabilityEvents({
    clinicId,
    dateRange,
    selectedStaff,
    currentView,
    appointmentEvents,
    staffMembers,
  });

  // Process appointments for weekly view
  const processedAppointments = useProcessedAppointments(appointmentEvents, currentView);

  // Combine all events (use processed appointments for weekly view)
  const allEvents: CalendarEvent[] = useMemo(() => {
    return [...processedAppointments, ...availabilityEvents];
  }, [processedAppointments, availabilityEvents]);

  // Check if we have any data to show
  const hasNoData = appointmentEvents.length === 0 && availabilityEvents.length === 0;

  // Loading state
  const isLoading = isLoadingStaff || isLoadingAppointments || isLoadingAvailability;

  return {
    appointmentEvents,
    availabilityEvents,
    processedAppointments,
    allEvents,
    staffMembers,
    appointmentsData,
    hasNoData,
    isLoading,
    isLoadingStaff,
    isLoadingAppointments,
    isLoadingAvailability,
  };
};