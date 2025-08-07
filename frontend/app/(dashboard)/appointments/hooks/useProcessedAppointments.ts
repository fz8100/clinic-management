import { useMemo } from "react";
import moment from "moment";
import { AppointmentEvent } from "../types";
import { View } from "react-big-calendar";

export const useProcessedAppointments = (
  appointmentEvents: AppointmentEvent[],
  currentView: View
) => {
  // Process appointments for weekly view - limit to 3 per hour slot
  const processedAppointments = useMemo(() => {
    if (currentView !== "week") return appointmentEvents;

    const grouped: { [key: string]: AppointmentEvent[] } = {};
    const processed: AppointmentEvent[] = [];

    // Group appointments by hour slot (date + hour)
    appointmentEvents.forEach((appointment) => {
      const hourKey = `${moment(appointment.start).format("YYYY-MM-DD-HH")}`;
      if (!grouped[hourKey]) {
        grouped[hourKey] = [];
      }
      grouped[hourKey].push(appointment);
    });

    // Take only first 3 appointments per hour and create show more indicators
    Object.entries(grouped).forEach(([hourKey, appointments]) => {
      const sortedAppointments = appointments.sort(
        (a, b) => moment(a.start).valueOf() - moment(b.start).valueOf()
      );

      // Add first 3 appointments
      processed.push(...sortedAppointments.slice(0, 3));

      // If there are more than 3, create a "show more" event
      if (sortedAppointments.length > 3) {
        const firstAppointment = sortedAppointments[0];
        const showMoreEvent: AppointmentEvent = {
          id: `showmore-${hourKey}`,
          appointmentId: `showmore-${hourKey}`,
          title: `+${sortedAppointments.length - 3} more`,
          start: new Date(
            moment(firstAppointment.start).add(45, "minutes").valueOf()
          ), // Position near end of hour
          end: new Date(
            moment(firstAppointment.start).add(55, "minutes").valueOf()
          ),
          patientName: `+${sortedAppointments.length - 3} more appointments`,
          staffName: "Show More",
          type: "show-more" as any,
          status: "show-more" as any,
          duration: 10,
          notes: `Click to view all ${
            sortedAppointments.length
          } appointments for ${moment(firstAppointment.start).format(
            "h:mm A"
          )}`,
        };
        processed.push(showMoreEvent);
      }
    });

    return processed;
  }, [appointmentEvents, currentView]);

  return processedAppointments;
};