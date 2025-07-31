"use client";

import React, { useState, useMemo, useCallback } from "react";
import { Calendar, momentLocalizer, Event, View } from "react-big-calendar";
import moment from "moment";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import {
  useGetStaffAvailabilityQuery,
  type TimeSlot,
} from "@/store/api/staffAvailabilityApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
import { Card, CardContent } from "@/components/ui/card";
import { UserCheck } from "lucide-react";
import AvailabilityManagement from "../modals/availability-management";
import { AppointmentEvent, AvailabilityEvent, CalendarEvent, TimeSlotFormatterProps } from "./types";
import { getCalendarStyles } from "./utils";
import CustomMonthView from "./components/CustomMonthView";
import AppointmentManagement from "../modals/appointment-management";

// Setup the localizer for react-big-calendar with 24-hour format and local timezone
const localizer = momentLocalizer(moment);

// Define 24-hour time formats
const formats = {
  timeGutterFormat: "HH:mm",
  eventTimeRangeFormat: ({ start, end }: TimeSlotFormatterProps, culture: any, localizer: any) =>
    localizer.format(start, "HH:mm", culture) +
    " - " +
    localizer.format(end, "HH:mm", culture),
  dayHeaderFormat: "dddd MMM DD",
  dayRangeHeaderFormat: ({ start, end }: TimeSlotFormatterProps, culture: any, localizer: any) =>
    localizer.format(start, "MMM DD", culture) +
    " - " +
    localizer.format(end, "MMM DD", culture),
};

export default function StaffAvailabilityPage() {
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);

  // For admin users, allow staff selection; for staff users, use their own ID
  const [selectedStaff, setSelectedStaff] = useState<string>(
    userRole === "staff" ? user?.userId || "" : ""
  );
  const [currentView, setCurrentView] = useState<View>("month");
  const [currentDate, setCurrentDate] = useState(new Date());

  // Sidebar states
  const [appointmentsSidebarOpen, setAppointmentsSidebarOpen] = useState(false);
  const [availabilitySidebarOpen, setAvailabilitySidebarOpen] = useState(false);
  const [selectedAppointments, setSelectedAppointments] = useState<
    AppointmentEvent[]
  >([]);
  const [selectedAppointment, setSelectedAppointment] =
    useState<AppointmentEvent | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  // Availability form state
  const [availabilityTimeSlots, setAvailabilityTimeSlots] = useState<
    TimeSlot[]
  >([{ startTime: "09:00", endTime: "17:00", isAvailable: true }]);
  const [availabilityNotes, setAvailabilityNotes] = useState("");

  const [editingAvailabilityId, setEditingAvailabilityId] = useState<
    string | null
  >(null);

  // Calculate date range for queries
  const dateRange = useMemo(() => {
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
  }, [currentDate, currentView]);

  // Fetch data - only fetch clinic users for clinic admins
  const { data: staffData } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    { skip: !clinicId || userRole === "staff" } // Skip for staff users
  );

  const {
    data: appointmentsData,
    isLoading: isLoadingAppointments,
    refetch: refetchAppointments,
  } = useGetAppointmentsQuery(
    selectedStaff
      ? {
          // SECURITY FIX: For staff users, only query by staffId (no clinicId)
          // This prevents the backend from returning clinic-wide data
          ...(userRole === "staff"
            ? { staffId: selectedStaff } // Staff users: only staffId parameter
            : { clinicId, staffId: selectedStaff }), // Admins: both parameters
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        }
      : undefined,
    { skip: !selectedStaff }
  );

  const {
    data: availabilityData,
    isLoading: isLoadingAvailability,
    refetch: refetchAvailability,
  } = useGetStaffAvailabilityQuery(
    clinicId && selectedStaff
      ? {
          // Always specify staffId explicitly for security
          staffId: selectedStaff,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        }
      : userRole === "staff" && user?.userId
      ? {
          // For staff users, only query their own data
          staffId: user.userId,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        }
      : undefined,
    { skip: !clinicId || (!selectedStaff && userRole !== "staff") }
  );
  // Filter staff members only (for admin view)
  const staffMembers = useMemo(() => {
    if (userRole === "staff") {
      // For staff users, create a minimal staff member object for themselves
      return user
        ? [
            {
              userId: user.userId,
              firstName: user.firstName || "",
              lastName: user.lastName || "",
              email: user.email || "",
              role: "staff",
            },
          ]
        : [];
    }
    return staffData?.users?.filter((user) => user.role === "staff") || [];
  }, [staffData, userRole, user]);

  // Process availability into calendar events
  const availabilityEvents: AvailabilityEvent[] = useMemo(() => {
    if (!availabilityData?.availability) return [];

    const events: AvailabilityEvent[] = [];

    availabilityData.availability.forEach((availability) => {
      const staff = staffMembers.find((s) => s.userId === availability.staffId);
      const staffName = staff
        ? `${staff.firstName} ${staff.lastName}`
        : "Unknown Staff";

      availability.timeSlots.forEach((slot, index) => {
        // FIX: Use moment.js for consistent date/time parsing in local timezone
        const startDate = moment(`${availability.date}T${slot.startTime}:00`)
          .local()
          .toDate();
        const endDate = moment(`${availability.date}T${slot.endTime}:00`)
          .local()
          .toDate();

        // Debug logging for availability positioning
        if (process.env.NODE_ENV === "development" && index === 0) {
          console.log("Availability time debug:", {
            date: availability.date,
            slot: slot,
            parsedStart: startDate,
            parsedEnd: endDate,
            startHour: startDate.getHours(),
          });
        }

        events.push({
          id: `${availability.availabilityId}-${index}`,
          type: "availability" as const,
          title: slot.isAvailable ? "Available" : "Busy",
          start: startDate,
          end: endDate,
          staffId: availability.staffId,
          staffName,
          isAvailable: slot.isAvailable,
          availabilityId: availability.availabilityId,
        } as AvailabilityEvent);
      });
    });

    return events;
  }, [availabilityData, staffMembers]);

  // Event style getter
  const eventStyleGetter = useCallback(
    (event: CalendarEvent) => {
      return getCalendarStyles(event, availabilityEvents);
    },
    [availabilityEvents]
  );

  const handleSelectSlot = (slotInfo: { start: Date; end: Date }) => {
    // Open availability sidebar for any timeslot click
    const targetStaffId = userRole === "staff" ? user?.userId : selectedStaff;
    if (targetStaffId) {
      setSelectedDate(slotInfo.start);

      // Check if there's existing availability for this date
      const dateStr = moment(slotInfo.start).format("YYYY-MM-DD");
      const existingAvailability = availabilityData?.availability?.find(
        (avail) => avail.date === dateStr && avail.staffId === targetStaffId
      );

      if (existingAvailability) {
        // Load existing data for editing
        setAvailabilityTimeSlots(existingAvailability.timeSlots);
        setAvailabilityNotes(existingAvailability.notes || "");
        setEditingAvailabilityId(existingAvailability.availabilityId);
      } else {
        // Set default availability slot based on clicked time
        const startTime = moment(slotInfo.start).format("HH:mm");
        const endTime = moment(slotInfo.end).format("HH:mm");
        const actualEndTime =
          endTime === startTime
            ? moment(slotInfo.start).add(1, "hour").format("HH:mm")
            : endTime;

        setAvailabilityTimeSlots([
          {
            startTime,
            endTime: actualEndTime,
            isAvailable: true,
          },
        ]);
        setAvailabilityNotes("");
        setEditingAvailabilityId(null);
      }

      setAvailabilitySidebarOpen(true);
    }
  };

  // Process appointments into calendar events
  const appointmentEvents: AppointmentEvent[] = useMemo(() => {
    if (!appointmentsData?.appointments) return [];

    return appointmentsData.appointments.map((appointment) => {
      // FIX: Use moment.js for consistent date parsing to avoid timezone issues
      // Parse in local timezone to prevent calendar positioning errors
      const startDate = moment(appointment.appointmentDate).local().toDate();
      const endDate = moment(appointment.appointmentDate)
        .local()
        .add(appointment.duration, "minutes")
        .toDate();

      // Debug logging for time positioning issues
      if (process.env.NODE_ENV === "development") {
        console.log("Appointment time debug:", {
          appointmentId: appointment.appointmentId,
          originalDate: appointment.appointmentDate,
          parsedStart: startDate,
          parsedEnd: endDate,
          startHour: startDate.getHours(),
          startMinute: startDate.getMinutes(),
        });
      }

      const staff = staffMembers.find((s) => s.userId === appointment.staffId);
      const staffName = staff
        ? `${staff.firstName} ${staff.lastName}`
        : "Unknown Staff";

      return {
        id: appointment.appointmentId,
        appointmentId: appointment.appointmentId,
        title: appointment.type,
        start: startDate,
        end: endDate,
        staffName,
        type: appointment.type,
        status: appointment.status,
        duration: appointment.duration,
        notes: appointment.notes,
        staffId: appointment.staffId,
      } as AppointmentEvent;
    });
  }, [appointmentsData, staffMembers]);

  // Group appointments by date for month/week view
  const groupedAppointments = useMemo(() => {
    const groups: { [key: string]: AppointmentEvent[] } = {};

    appointmentEvents.forEach((appointment) => {
      const dateKey = moment(appointment.start).format("YYYY-MM-DD");
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(appointment);
    });

    return groups;
  }, [appointmentEvents]);

  // Create calendar events based on view
  const calendarEvents: CalendarEvent[] = useMemo(() => {
    const events: CalendarEvent[] = [];

    if (currentView === "day" || currentView === "week") {
      // Show all appointments individually in day and week view at their actual times
      appointmentEvents.forEach((appointment) => {
        events.push({
          ...appointment,
          resource: { type: "appointment", appointment },
        });
      });
    } else {
      // Show summaries only in month view
      Object.entries(groupedAppointments).forEach(([dateKey, appointments]) => {
        if (appointments.length > 0) {
          const dayStart = moment(dateKey).startOf("day").toDate();
          const dayEnd = moment(dateKey).startOf("day").add(1, "hour").toDate();

          const title =
            appointments.length === 1
              ? `${appointments[0].type}`
              : `${appointments.length} appointments`;

          events.push({
            id: `summary-${dateKey}`,
            title: title,
            start: dayStart,
            end: dayEnd,
            resource: { type: "summary", appointments, dateKey },
          } as CalendarEvent);
        }
      });
    }

    // Add availability events for all views
    availabilityEvents.forEach((event) => {
      events.push({
        id: event.id,
        title: event.title,
        start: event.start,
        end: event.end,
        resource: { type: "availability" as const },
      } as CalendarEvent);
    });

    return events;
  }, [appointmentEvents, availabilityEvents, groupedAppointments, currentView]);

  // Redirect if not staff or admin
  if (userRole !== "staff" && userRole !== "clinic_admin") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  const handleSelectEvent = (
    event:
      | CalendarEvent
      | AppointmentEvent
      | { appointments: AppointmentEvent[] }
  ) => {
    // Handle custom month view events
    if ("appointments" in event) {
      // Multiple appointments selected
      setSelectedAppointments(event.appointments);
      setSelectedAppointment(null);
      setAppointmentsSidebarOpen(true);
      return;
    }

    // Handle single appointment from custom month view
    if ("appointmentId" in event) {
      setSelectedAppointment(event as AppointmentEvent);
      setSelectedAppointments([]);
      setAppointmentsSidebarOpen(true);
      return;
    }

    // Handle react-big-calendar events
    const calendarEvent = event as CalendarEvent;
    if (calendarEvent.resource?.type === "summary") {
      // Open appointments sidebar with appointments for this day
      setSelectedAppointments(calendarEvent.resource.appointments || []);
      setSelectedAppointment(null);
      setAppointmentsSidebarOpen(true);
    } else if (calendarEvent.resource?.type === "appointment") {
      // Open appointments sidebar with specific appointment details
      setSelectedAppointment(calendarEvent.resource.appointment!);
      setSelectedAppointments([]);
      setAppointmentsSidebarOpen(true);
    }
  };

  if (isLoadingAppointments || isLoadingAvailability) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">
            Loading availability...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {userRole === "staff" ? "My Availability" : "Staff Availability"}
          </h1>
          <p className="text-muted-foreground">
            {userRole === "staff"
              ? "Manage your availability and view appointments"
              : "View and manage staff availability schedules"}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        {/* Legend */}
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-cyan-500 rounded"></div>
            <span>Appointments</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span>Available</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span>Busy</span>
          </div>
        </div>

        {/* View Controls */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setCurrentView("month")}
            className={`px-3 py-1 text-sm rounded ${
              currentView === "month"
                ? "bg-blue-500 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Month
          </button>
          <button
            onClick={() => setCurrentView("week")}
            className={`px-3 py-1 text-sm rounded ${
              currentView === "week"
                ? "bg-blue-500 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Week
          </button>
          <button
            onClick={() => setCurrentView("day")}
            className={`px-3 py-1 text-sm rounded ${
              currentView === "day"
                ? "bg-blue-500 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Day
          </button>
        </div>
      </div>

      {/* Calendar */}
      <Card>
        <CardContent className="p-6">
          <div style={{ overflow: "hidden" }}>
            {currentView === "month" ? (
              <CustomMonthView
                currentDate={currentDate}
                onNavigate={setCurrentDate}
                appointmentEvents={appointmentEvents}
                availabilityEvents={availabilityEvents}
                onSelectSlot={handleSelectSlot}
                onSelectEvent={handleSelectEvent}
              />
            ) : (
              <Calendar<CalendarEvent>
                localizer={localizer}
                events={calendarEvents}
                startAccessor={(event) => event.start}
                endAccessor={(event) => event.end}
                style={{ height: "100%", minHeight: "600px" }}
                onSelectEvent={handleSelectEvent}
                onSelectSlot={handleSelectSlot}
                selectable
                view={currentView}
                onView={setCurrentView}
                date={currentDate}
                onNavigate={setCurrentDate}
                formats={formats}
                step={15}
                timeslots={2}
                min={new Date(2024, 0, 1, 0, 0)} // 12:00 AM (midnight)
                max={new Date(2024, 0, 1, 23, 59)} // 11:59 PM
                views={["month", "week", "day"]}
                eventPropGetter={(event) => {
                  const className = eventStyleGetter(
                    event as AppointmentEvent | AvailabilityEvent
                  );
                  return { className };
                }}
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Appointments Sidebar */}
      <AppointmentManagement
        appointmentsSidebarOpen={appointmentsSidebarOpen}
        selectedAppointments={selectedAppointments}
        selectedAppointment={selectedAppointment}
        setAppointmentsSidebarOpen={setAppointmentsSidebarOpen}
        refetchAppointments={refetchAppointments}
      />

      {/* Availability Management Sidebar */}
      <AvailabilityManagement
        availabilityData={availabilityData}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        availabilitySidebarOpen={availabilitySidebarOpen}
        setAvailabilitySidebarOpen={setAvailabilitySidebarOpen}
        availabilityTimeSlots={availabilityTimeSlots}
        setAvailabilityTimeSlots={setAvailabilityTimeSlots}
        availabilityNotes={availabilityNotes}
        setAvailabilityNotes={setAvailabilityNotes}
        editingAvailabilityId={editingAvailabilityId}
        setEditingAvailabilityId={setEditingAvailabilityId}
        refetchAvailability={refetchAvailability}
        selectedStaff={selectedStaff}
      />
    </div>
  );
}
