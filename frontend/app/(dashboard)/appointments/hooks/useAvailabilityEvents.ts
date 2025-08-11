import { useMemo } from "react";
import moment from "moment";
import { useGetStaffAvailabilityQuery } from "@/store/api/staffAvailabilityApi";
import { useAuthStateReady } from "@/hooks/useAuthStateReady";
import { 
  AppointmentEvent, 
  AvailabilityEvent, 
  UseAvailabilityEventsProps,
  StaffMember,
  TimeSlot
} from "../types";
import { mergeOverlappingTimeSlots } from "../utils/timeSlotMerger";
import { createAvailabilitySegments } from "../utils/availabilitySegments";

export const useAvailabilityEvents = ({
  clinicId,
  dateRange,
  selectedStaff,
  currentView,
  appointmentEvents,
  staffMembers,
}: UseAvailabilityEventsProps) => {
  // Fetch availability data
  const { data: availabilityData, isLoading: isLoadingAvailability } =
    useGetStaffAvailabilityQuery(
      clinicId
        ? {
            clinicId,
            startDate: dateRange.startDate,
            endDate: dateRange.endDate,
            ...(selectedStaff !== "all" && { staffId: selectedStaff }),
          }
        : undefined,
      {
        skip: !clinicId,
        refetchOnMountOrArgChange: 300, // Cache availability for 5 minutes
        refetchOnReconnect: false,
      }
    );

  // Process availability into calendar events, subtracting appointment durations
  const availabilityEvents: AvailabilityEvent[] = useMemo(() => {
    if (!availabilityData?.availability || currentView !== "day") return [];

    // First, collect all availability slots grouped by staff
    const staffAvailabilitySlots: { [staffId: string]: TimeSlot[] } = {};

    availabilityData.availability.forEach((availability) => {
      const staff = staffMembers.find((s) => s.userId === availability.staffId);
      const staffName = staff
        ? `${staff.firstName} ${staff.lastName}`
        : "Unknown Staff";

      if (!staffAvailabilitySlots[availability.staffId]) {
        staffAvailabilitySlots[availability.staffId] = [];
      }

      availability.timeSlots.forEach((slot) => {
        if (!slot.isAvailable) return; // Skip unavailable slots
        
        const slotStartDate = new Date(`${availability.date}T${slot.startTime}:00`);
        const slotEndDate = new Date(`${availability.date}T${slot.endTime}:00`);

        staffAvailabilitySlots[availability.staffId].push({
          start: slotStartDate,
          end: slotEndDate,
          staffName,
        });
      });
    });

    const events: AvailabilityEvent[] = [];

    // Process each staff member's availability
    Object.entries(staffAvailabilitySlots).forEach(([staffId, slots]) => {
      if (slots.length === 0) return;

      const staffName = slots[0].staffName || "Unknown Staff";

      // Merge overlapping time slots for the same staff
      const mergedSlots = mergeOverlappingTimeSlots(slots);

      // Process each merged slot
      mergedSlots.forEach((mergedSlot, slotIndex) => {
        // Find appointments that overlap with this availability slot for the same staff
        const overlappingAppointments = appointmentEvents.filter((apt) => {
          const aptStart = new Date(apt.start);
          const aptEnd = new Date(apt.end);
          
          // Check if appointment is for the same staff and date, and overlaps with slot
          return (
            apt.staffName === staffName &&
            moment(aptStart).format("YYYY-MM-DD") === moment(mergedSlot.start).format("YYYY-MM-DD") &&
            aptStart < mergedSlot.end && aptEnd > mergedSlot.start
          );
        });

        if (overlappingAppointments.length === 0) {
          // No appointments, show full availability block
          events.push({
            id: `${staffId}-merged-${slotIndex}`,
            type: "availability",
            title: `${staffName} - Available`,
            start: mergedSlot.start,
            end: mergedSlot.end,
            staffId: staffId,
            staffName: staffName,
            isAvailable: true,
          });
        } else {
          // Create availability segments excluding appointment times
          const segments = createAvailabilitySegments(
            mergedSlot.start,
            mergedSlot.end,
            overlappingAppointments
          );

          segments.forEach((segment, segIndex) => {
            events.push({
              id: `${staffId}-merged-${slotIndex}-${segIndex}`,
              type: "availability",
              title: `${staffName} - Available`,
              start: segment.start,
              end: segment.end,
              staffId: staffId,
              staffName: staffName,
              isAvailable: true,
            });
          });
        }
      });
    });

    return events;
  }, [availabilityData, staffMembers, currentView, appointmentEvents]);

  return {
    availabilityEvents,
    isLoadingAvailability,
  };
};