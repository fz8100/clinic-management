import { AvailabilityEvent, CalendarEvent } from "../types";

export const getCalendarStyles = (
  event: CalendarEvent,
  availabilityEvents: AvailabilityEvent[]
): string => {
  let calendarEventClass =
    "border text-xs rounded-md px-2 py-1 !left-0 font-mono";

  if (event.resource?.type === "summary") {
    calendarEventClass = `${calendarEventClass} bg-blue-100 border-blue-500 text-blue-700`;
  } else if (event.resource?.type === "availability") {
    // Find the corresponding availability event to get the availability status
    const availEvent = availabilityEvents.find(
      (avail) => avail.id === event.id
    );
    calendarEventClass = availEvent?.isAvailable
      ? `${calendarEventClass} bg-green-100 border-green-300 text-green-800`
      : `${calendarEventClass} bg-red-100 border-red-300 text-red-800`;
    return calendarEventClass;
  } else if (event.resource?.type === "appointment") {
    // Regular appointment in day view
    const appointment = event.resource.appointment!;
    switch (appointment.status) {
      case "scheduled":
        calendarEventClass = `${calendarEventClass} bg-yellow-100 border-yellow-300 text-yellow-800`;
        break;
      case "confirmed":
        calendarEventClass = `${calendarEventClass} bg-blue-100 border-blue-300 text-blue-800`;
        break;
      case "in-progress":
        calendarEventClass = `${calendarEventClass} bg-purple-100 border-purple-300 text-purple-800`;
        break;
      case "completed":
        calendarEventClass = `${calendarEventClass} bg-green-100 border-green-300 text-green-500`;
        break;
      case "cancelled":
        calendarEventClass = `${calendarEventClass} bg-red-100 border-red-300 text-red-500`;
        break;
      case "no-show":
        calendarEventClass = `${calendarEventClass} bg-gray-100 border-gray-300 text-gray-500`;
        break;
      default:
        calendarEventClass = `${calendarEventClass} bg-cyan-100 border-cyan-300 text-cyan-800`;
        break;
    }
  }

  return calendarEventClass;
};
