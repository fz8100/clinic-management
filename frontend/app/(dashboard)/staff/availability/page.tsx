"use client";

import React, { useState, useMemo, useCallback, Suspense } from "react";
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ModernPageHeader,
  ModernSectionCard,
  ModernLoadingState,
} from "@/components/ui/modern/ModernComponents";
import {
  Calendar as CalendarIcon,
  Clock,
  UserCheck,
  Shield,
  Eye,
  Users,
  Activity,
  CheckCircle,
  AlertCircle,
  MapPin,
} from "lucide-react";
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
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <ModernPageHeader
          title="Access Denied"
          description="You don't have permission to access this page"
          icon={Shield}
          variant="danger"
        />
        <ModernSectionCard
          title="Authorization Required"
          description="Please contact your administrator for access"
          icon={UserCheck}
          variant="warning"
          className="max-w-md mx-auto"
        >
          <div className="text-center py-8">
            <AlertCircle className="mx-auto h-12 w-12 text-amber-500 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              Access Denied
            </h3>
            <p className="text-muted-foreground">
              You don't have permission to access this page.
            </p>
          </div>
        </ModernSectionCard>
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
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <ModernPageHeader
          title={userRole === "staff" ? "My Availability" : "Staff Availability"}
          description="Loading your schedule information..."
          icon={CalendarIcon}
          variant="primary"
        />
        <ModernSectionCard
          title="Loading Calendar"
          description="Please wait while we load your availability data"
          icon={Clock}
          variant="info"
        >
          <div className="flex justify-center py-12">
            <ModernLoadingState title="Loading availability..." />
          </div>
        </ModernSectionCard>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Modern Header */}
      <ModernPageHeader
        title={userRole === "staff" ? "My Availability" : "Staff Availability"}
        description={userRole === "staff"
          ? "Manage your availability and view appointments"
          : "View and manage staff availability schedules"}
        icon={CalendarIcon}
        variant="primary"
        stats={[
          { 
            label: "Today's Appointments", 
            value: appointmentEvents.filter(apt => 
              moment(apt.start).format('YYYY-MM-DD') === moment().format('YYYY-MM-DD')
            ).length.toString()
          },
          { 
            label: "This Week", 
            value: appointmentEvents.filter(apt => 
              moment(apt.start).isSame(moment(), 'week')
            ).length.toString()
          }
        ]}
      />

      {/* Modern Controls */}
      <ModernSectionCard
        title="Calendar Controls"
        description="Legend and view options"
        icon={Activity}
        variant="secondary"
        className="lg:col-span-full"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2 bg-gradient-to-r from-cyan-50 to-cyan-100 px-3 py-2 rounded-lg border border-cyan-200">
              <div className="w-3 h-3 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-full shadow-sm"></div>
              <span className="font-medium text-cyan-800">Appointments</span>
            </div>
            <div className="flex items-center gap-2 bg-gradient-to-r from-emerald-50 to-emerald-100 px-3 py-2 rounded-lg border border-emerald-200">
              <div className="w-3 h-3 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full shadow-sm"></div>
              <span className="font-medium text-emerald-800">Available</span>
            </div>
            <div className="flex items-center gap-2 bg-gradient-to-r from-red-50 to-red-100 px-3 py-2 rounded-lg border border-red-200">
              <div className="w-3 h-3 bg-gradient-to-br from-red-500 to-red-600 rounded-full shadow-sm"></div>
              <span className="font-medium text-red-800">Busy</span>
            </div>
          </div>

          {/* View Controls */}
          <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-lg border">
            {(['month', 'week', 'day'] as const).map((view) => (
              <Button
                key={view}
                onClick={() => setCurrentView(view)}
                size="sm"
                variant={currentView === view ? "default" : "ghost"}
                className={currentView === view 
                  ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg"
                  : "hover:bg-white hover:shadow-sm"
                }
              >
                <Eye className="h-4 w-4 mr-2" />
                {view.charAt(0).toUpperCase() + view.slice(1)}
              </Button>
            ))}
          </div>
        </div>
      </ModernSectionCard>

      {/* Modern Calendar */}
      <ModernSectionCard
        title={`${currentView.charAt(0).toUpperCase() + currentView.slice(1)} View`}
        description={`${moment(currentDate).format('MMMM YYYY')} - Click on time slots to manage availability`}
        icon={CalendarIcon}
        variant="primary"
        className="overflow-hidden"
      >
        <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl border border-gray-200 overflow-hidden">
          <Suspense fallback={
            <div className="flex justify-center items-center h-96">
              <ModernLoadingState title="Loading calendar..." />
            </div>
          }>
            <div style={{ overflow: "hidden", minHeight: "600px" }}>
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
          </Suspense>
        </div>
      </ModernSectionCard>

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
