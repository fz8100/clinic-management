import { AppointmentEvent, TimeSlot } from "../types";

// Helper function to create availability segments excluding appointment times
export const createAvailabilitySegments = (
  slotStart: Date,
  slotEnd: Date,
  appointments: AppointmentEvent[]
): TimeSlot[] => {
  const segments: TimeSlot[] = [];
  
  // Sort appointments by start time
  const sortedAppointments = appointments
    .map(apt => ({
      start: new Date(apt.start),
      end: new Date(apt.end)
    }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  let currentStart = new Date(slotStart);

  sortedAppointments.forEach((apt) => {
    const aptStart = new Date(Math.max(apt.start.getTime(), slotStart.getTime()));
    const aptEnd = new Date(Math.min(apt.end.getTime(), slotEnd.getTime()));

    // Add segment before appointment if there's a gap
    if (currentStart < aptStart) {
      segments.push({
        start: new Date(currentStart),
        end: new Date(aptStart)
      });
    }

    // Move current start to after the appointment
    currentStart = new Date(Math.max(currentStart.getTime(), aptEnd.getTime()));
  });

  // Add final segment if there's time remaining
  if (currentStart < slotEnd) {
    segments.push({
      start: new Date(currentStart),
      end: new Date(slotEnd)
    });
  }

  // Filter out segments that are too short (less than 5 minutes)
  return segments.filter(segment => 
    segment.end.getTime() - segment.start.getTime() >= 5 * 60 * 1000
  );
};