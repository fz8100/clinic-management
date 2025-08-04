import moment from "moment";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { DateRange, Appointment } from "../types";

// Calendar formats for react-big-calendar with 24-hour format
export const calendarFormats = {
  timeGutterFormat: "h:mm A",
  eventTimeRangeFormat: (
    { start, end }: { start: Date; end: Date },
    culture: string | undefined,
    localizer: any
  ) =>
    localizer.format(start, "h:mm A", culture) +
    " - " +
    localizer.format(end, "h:mm A", culture),
  dayHeaderFormat: "dddd MMM DD",
  dayRangeHeaderFormat: (
    { start, end }: { start: Date; end: Date },
    culture: string | undefined,
    localizer: any
  ) =>
    localizer.format(start, "MMM DD", culture) +
    " - " +
    localizer.format(end, "MMM DD", culture),
  agendaTimeFormat: "h:mm A",
  agendaTimeRangeFormat: (
    { start, end }: { start: Date; end: Date },
    culture: string | undefined,
    localizer: any
  ) =>
    localizer.format(start, "h:mm A", culture) +
    " - " +
    localizer.format(end, "h:mm A", culture),
};

// Date range calculation helper
export const calculateDateRange = (currentDate: Date, currentView: string): DateRange => {
  const start = moment(currentDate).startOf(
    currentView === "day" ? "day" : "month"
  );
  const end = moment(currentDate).endOf(
    currentView === "day" ? "day" : "month"
  );

  if (currentView === "week") {
    start.startOf("week");
    end.endOf("week");
  }

  return {
    startDate: start.format("YYYY-MM-DD"),
    endDate: end.format("YYYY-MM-DD"),
  };
};

// Event handlers
export const createEventHandlers = (
  router: AppRouterInstance,
  appointmentsData: any,
  setSelectedAppointment: (appointment: Appointment | undefined) => void,
  setViewSidebarOpen: (open: boolean) => void,
  selectedStaff: string
) => {
  const handleSelectEvent = (
    event: any,
    e: React.SyntheticEvent<HTMLElement, globalThis.Event>
  ) => {
    // Ignore availability events - they should not be clickable
    if ("type" in event && event.type === "availability") {
      return;
    }

    // Cast to AppointmentEvent as needed
    if ("appointmentId" in event) {
      const appointmentEvent = event;

      // Handle "show more" events by navigating to daily view
      if (appointmentEvent.type === "show-more") {
        const dateStr = moment(appointmentEvent.start).format("YYYY-MM-DD");
        router.push(`/clinic-admin/appointments/daily?date=${dateStr}`);
        return;
      }

      const selectedAppointment = appointmentsData?.appointments?.find(
        (apt: any) => apt.appointmentId === appointmentEvent.appointmentId
      );
      console.log("Selected appointment:", event);
      setSelectedAppointment(selectedAppointment);
      setViewSidebarOpen(true);
    }
  };

  const handleSelectSlot = (slotInfo: { start: Date; end: Date }) => {
    // Reset scroll position of the main container before navigation
    const mainElement = document.querySelector("main");
    if (mainElement) {
      mainElement.scrollTop = 0;
    }

    // Navigate to create appointment page with the selected time
    const searchParams = new URLSearchParams({
      date: moment(slotInfo.start).format("YYYY-MM-DD"),
      time: moment(slotInfo.start).format("HH:mm"),
      duration: moment(slotInfo.end)
        .diff(moment(slotInfo.start), "minutes")
        .toString(),
      ...(selectedStaff !== "all" && { staffId: selectedStaff }),
    });

    router.push(`/clinic-admin/appointments/new?${searchParams.toString()}`);
  };

  const handleShowMore = (events: any[], date: Date) => {
    const dateStr = moment(date).format("YYYY-MM-DD");
    router.push(`/clinic-admin/appointments/daily?date=${dateStr}`);
  };

  return {
    handleSelectEvent,
    handleSelectSlot,
    handleShowMore,
  };
};