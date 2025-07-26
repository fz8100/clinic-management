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
  useCreateStaffAvailabilityMutation,
  useDeleteStaffAvailabilityMutation,
  type TimeSlot,
} from "@/store/api/staffAvailabilityApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Calendar as CalendarIcon,
  Clock,
  Users,
  UserCheck,
  Plus,
  ChevronDown,
  ChevronUp,
  Save,
  Trash2,
  Edit,
} from "lucide-react";

// Setup the localizer for react-big-calendar with 24-hour format and local timezone
const localizer = momentLocalizer(moment);

// Utility function to parse dates consistently for calendar display
const parseCalendarDate = (dateString: string): Date => {
  // Ensure we parse in local timezone and handle both ISO strings and date+time combinations
  const parsed = moment(dateString);
  
  // If parsing failed or resulted in invalid date, log error
  if (!parsed.isValid()) {
    console.error('Invalid date string for calendar:', dateString);
    return new Date(); // fallback to current time
  }
  
  return parsed.toDate();
};

// Define 24-hour time formats
const formats = {
  timeGutterFormat: "HH:mm",
  eventTimeRangeFormat: ({ start, end }, culture, localizer) =>
    localizer.format(start, "HH:mm", culture) +
    " - " +
    localizer.format(end, "HH:mm", culture),
  dayHeaderFormat: "dddd MMM DD",
  dayRangeHeaderFormat: ({ start, end }, culture, localizer) =>
    localizer.format(start, "MMM DD", culture) +
    " - " +
    localizer.format(end, "MMM DD", culture),
};

interface AppointmentEvent extends Event {
  id: string;
  appointmentId: string;
  patientName: string;
  staffName: string;
  type: string;
  status: string;
  duration: number;
  notes?: string;
  staffId: string;
}

interface AvailabilityEvent extends Event {
  id: string;
  type: "availability";
  staffId: string;
  staffName: string;
  isAvailable: boolean;
  availabilityId: string;
}

interface CalendarEvent extends Event {
  id: string;
  resource?: {
    type: "summary" | "appointment" | "availability";
    appointments?: AppointmentEvent[];
    dateKey?: string;
    appointment?: AppointmentEvent;
  };
}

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
  const [expandedAccordions, setExpandedAccordions] = useState<Set<string>>(
    new Set()
  );

  // Availability form state
  const [availabilityTimeSlots, setAvailabilityTimeSlots] = useState<
    TimeSlot[]
  >([{ startTime: "09:00", endTime: "17:00", isAvailable: true }]);
  const [availabilityNotes, setAvailabilityNotes] = useState("");
  const [editingAvailabilityId, setEditingAvailabilityId] = useState<
    string | null
  >(null);

  // Mutations and data fetching - moved before conditional return
  const [createStaffAvailability, { isLoading: isCreating }] =
    useCreateStaffAvailabilityMutation();
  const [deleteStaffAvailability, { isLoading: isDeleting }] =
    useDeleteStaffAvailabilityMutation();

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

  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery(
      selectedStaff
        ? {
            // SECURITY FIX: For staff users, only query by staffId (no clinicId)
            // This prevents the backend from returning clinic-wide data
            ...(userRole === "staff" 
              ? { staffId: selectedStaff } // Staff users: only staffId parameter
              : { clinicId, staffId: selectedStaff } // Admins: both parameters
            ),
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

  // Process appointments into calendar events
  const appointmentEvents: AppointmentEvent[] = useMemo(() => {
    if (!appointmentsData?.appointments) return [];

    return appointmentsData.appointments.map((appointment) => {
      // FIX: Use moment.js for consistent date parsing to avoid timezone issues
      // Parse in local timezone to prevent calendar positioning errors
      const startDate = moment(appointment.appointmentDate).local().toDate();
      const endDate = moment(appointment.appointmentDate)
        .local()
        .add(appointment.duration, 'minutes')
        .toDate();
      
      // Debug logging for time positioning issues
      if (process.env.NODE_ENV === 'development') {
        console.log('Appointment time debug:', {
          appointmentId: appointment.appointmentId,
          originalDate: appointment.appointmentDate,
          parsedStart: startDate,
          parsedEnd: endDate,
          startHour: startDate.getHours(),
          startMinute: startDate.getMinutes()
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
        patientName: appointment.patientId, // In real app, you'd fetch patient data
        staffName,
        type: appointment.type,
        status: appointment.status,
        duration: appointment.duration,
        notes: appointment.notes,
        staffId: appointment.staffId,
      };
    });
  }, [appointmentsData, staffMembers]);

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
        const startDate = moment(`${availability.date}T${slot.startTime}:00`).local().toDate();
        const endDate = moment(`${availability.date}T${slot.endTime}:00`).local().toDate();
        
        // Debug logging for availability positioning
        if (process.env.NODE_ENV === 'development' && index === 0) {
          console.log('Availability time debug:', {
            date: availability.date,
            slot: slot,
            parsedStart: startDate,
            parsedEnd: endDate,
            startHour: startDate.getHours()
          });
        }

        events.push({
          id: `${availability.availabilityId}-${index}`,
          type: "availability",
          title: slot.isAvailable ? "Available" : "Busy",
          start: startDate,
          end: endDate,
          staffId: availability.staffId,
          staffName,
          isAvailable: slot.isAvailable,
          availabilityId: availability.availabilityId,
        });
      });
    });

    return events;
  }, [availabilityData, staffMembers]);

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

    if (currentView === "day") {
      // Show all appointments individually in day view
      appointmentEvents.forEach((appointment) => {
        events.push({
          ...appointment,
          resource: { type: "appointment", appointment },
        });
      });
    } else {
      // Show summaries in month/week view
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
          });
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
      });
    });

    return events;
  }, [appointmentEvents, availabilityEvents, groupedAppointments, currentView]);

  // Event style getter
  const eventStyleGetter = useCallback(
    (event: CalendarEvent) => {
      let backgroundColor = "#3174ad";
      let borderColor = "#3174ad";

      if (event.resource?.type === "summary") {
        backgroundColor = "#06b6d4";
        borderColor = backgroundColor;
      } else if (event.resource?.type === "availability") {
        // Find the corresponding availability event to get the availability status
        const availEvent = availabilityEvents.find(
          (avail) => avail.id === event.id
        );
        backgroundColor = availEvent?.isAvailable ? "#22c55e" : "#ef4444";
        borderColor = backgroundColor;
        return {
          style: {
            backgroundColor,
            borderColor,
            opacity: 0.7,
            color: "white",
            border: "none",
            fontSize: "12px",
          },
        };
      } else if (event.resource?.type === "appointment") {
        // Regular appointment in day view
        const appointment = event.resource.appointment!;
        switch (appointment.status) {
          case "scheduled":
            backgroundColor = "#f59e0b";
            break;
          case "confirmed":
            backgroundColor = "#06b6d4";
            break;
          case "in-progress":
            backgroundColor = "#8b5cf6";
            break;
          case "completed":
            backgroundColor = "#22c55e";
            break;
          case "cancelled":
            backgroundColor = "#ef4444";
            break;
          case "no-show":
            backgroundColor = "#6b7280";
            break;
        }
      }

      return {
        style: {
          backgroundColor,
          borderColor,
          color: "white",
          border: "none",
        },
      };
    },
    [availabilityEvents]
  );

  const handleSelectEvent = (event: CalendarEvent) => {
    if (event.resource?.type === "summary") {
      // Open appointments sidebar with appointments for this day
      setSelectedAppointments(event.resource.appointments || []);
      setSelectedAppointment(null);
      setAppointmentsSidebarOpen(true);
    } else if (event.resource?.type === "appointment") {
      // Open appointments sidebar with specific appointment details
      setSelectedAppointment(event.resource.appointment!);
      setSelectedAppointments([]);
      setAppointmentsSidebarOpen(true);
    }
  };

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

  const handleAccordionToggle = (appointmentId: string) => {
    const newExpanded = new Set(expandedAccordions);
    if (newExpanded.has(appointmentId)) {
      newExpanded.delete(appointmentId);
    } else {
      newExpanded.add(appointmentId);
    }
    setExpandedAccordions(newExpanded);
  };

  const addTimeSlot = () => {
    setAvailabilityTimeSlots([
      ...availabilityTimeSlots,
      {
        startTime: "09:00",
        endTime: "10:00",
        isAvailable: true,
      },
    ]);
  };

  const updateTimeSlot = (
    index: number,
    field: keyof TimeSlot,
    value: string | boolean
  ) => {
    const newSlots = [...availabilityTimeSlots];
    newSlots[index] = { ...newSlots[index], [field]: value };
    setAvailabilityTimeSlots(newSlots);
  };

  const removeTimeSlot = (index: number) => {
    setAvailabilityTimeSlots(
      availabilityTimeSlots.filter((_, i) => i !== index)
    );
  };

  const handleSaveAvailability = async () => {
    if (!selectedDate || !clinicId) return;

    const targetStaffId = userRole === "staff" ? user?.userId : selectedStaff;
    if (!targetStaffId) return;

    try {
      await createStaffAvailability({
        staffId: targetStaffId,
        clinicId,
        date: moment(selectedDate).format("YYYY-MM-DD"),
        timeSlots: availabilityTimeSlots,
        notes: availabilityNotes,
      }).unwrap();

      // Close sidebar and refresh data
      setAvailabilitySidebarOpen(false);
      setSelectedDate(null);
      setEditingAvailabilityId(null);
      refetchAvailability();
    } catch (error) {
      console.error("Failed to save availability:", error);
    }
  };

  const handleDeleteAvailability = async () => {
    if (!editingAvailabilityId) return;

    try {
      await deleteStaffAvailability(editingAvailabilityId).unwrap();
      setAvailabilitySidebarOpen(false);
      setSelectedDate(null);
      setEditingAvailabilityId(null);
      refetchAvailability();
    } catch (error) {
      console.error("Failed to delete availability:", error);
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
        <div className="flex items-center space-x-4">
          {/* Staff selection for admins */}
          {userRole === "clinic_admin" && (
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4" />
              <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select staff member" />
                </SelectTrigger>
                <SelectContent>
                  {staffMembers.map((staff) => (
                    <SelectItem key={staff.userId} value={staff.userId}>
                      {staff.firstName} {staff.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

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
      </div>

      {/* Calendar */}
      <Card>
        <CardContent className="p-6">
          <div style={{ overflow: "hidden" }}>
            <Calendar
              localizer={localizer}
              events={calendarEvents}
              startAccessor="start"
              endAccessor="end"
              style={{ height: "100%", minHeight: "600px" }}
              onSelectEvent={handleSelectEvent}
              onSelectSlot={handleSelectSlot}
              selectable
              view={currentView}
              onView={setCurrentView}
              date={currentDate}
              onNavigate={setCurrentDate}
              eventPropGetter={eventStyleGetter}
              formats={formats}
              step={15}
              timeslots={4}
              min={new Date(2024, 0, 1, 0, 0)} // 12:00 AM (midnight)
              max={new Date(2024, 0, 1, 23, 59)} // 11:59 PM
              views={["month", "week", "day"]}
            />
          </div>
        </CardContent>
      </Card>

      {/* Appointments Sidebar */}
      <Sheet
        open={appointmentsSidebarOpen}
        onOpenChange={setAppointmentsSidebarOpen}
      >
        <SheetContent side="right" className="w-96 overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              {selectedAppointment ? "Appointment Details" : "Appointments"}
            </SheetTitle>
            <SheetDescription>
              {selectedAppointment
                ? "View appointment information"
                : `${selectedAppointments.length} appointment(s) for this day`}
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            {selectedAppointment ? (
              // Single appointment details
              <AppointmentCard
                appointment={selectedAppointment}
                expanded={true}
              />
            ) : (
              // Multiple appointments with accordion
              selectedAppointments.map((appointment) => (
                <Collapsible
                  key={appointment.appointmentId}
                  open={expandedAccordions.has(appointment.appointmentId)}
                  onOpenChange={() =>
                    handleAccordionToggle(appointment.appointmentId)
                  }
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-between"
                    >
                      <span>
                        {moment(appointment.start).format("h:mm A")} -{" "}
                        {appointment.type}
                      </span>
                      {expandedAccordions.has(appointment.appointmentId) ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2">
                    <AppointmentCard
                      appointment={appointment}
                      expanded={expandedAccordions.has(
                        appointment.appointmentId
                      )}
                    />
                  </CollapsibleContent>
                </Collapsible>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Availability Management Sidebar */}
      <Sheet
        open={availabilitySidebarOpen}
        onOpenChange={setAvailabilitySidebarOpen}
      >
        <SheetContent side="right" className="w-96 overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              {editingAvailabilityId ? "Edit Availability" : "Set Availability"}
            </SheetTitle>
            <SheetDescription>
              Configure availability for{" "}
              {selectedDate && moment(selectedDate).format("MMMM Do, YYYY")}
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            {/* Time Slots */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Time Slots</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addTimeSlot}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Slot
                </Button>
              </div>

              {availabilityTimeSlots.map((slot, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-2 p-3 border rounded-md"
                >
                  <Input
                    type="time"
                    value={slot.startTime}
                    onChange={(e) =>
                      updateTimeSlot(index, "startTime", e.target.value)
                    }
                    className="w-24"
                  />
                  <span className="text-sm text-muted-foreground">to</span>
                  <Input
                    type="time"
                    value={slot.endTime}
                    onChange={(e) =>
                      updateTimeSlot(index, "endTime", e.target.value)
                    }
                    className="w-24"
                  />
                  <Select
                    value={slot.isAvailable.toString()}
                    onValueChange={(value) =>
                      updateTimeSlot(index, "isAvailable", value === "true")
                    }
                  >
                    <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Available</SelectItem>
                      <SelectItem value="false">Busy</SelectItem>
                    </SelectContent>
                  </Select>
                  {availabilityTimeSlots.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeTimeSlot(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <textarea
                id="notes"
                value={availabilityNotes}
                onChange={(e) => setAvailabilityNotes(e.target.value)}
                className="w-full min-h-[80px] px-3 py-2 border border-input rounded-md text-sm"
                placeholder="Add any additional notes..."
              />
            </div>

            {/* Actions */}
            <div className="flex justify-between">
              {editingAvailabilityId && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDeleteAvailability}
                  disabled={isDeleting}
                >
                  {isDeleting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </>
                  )}
                </Button>
              )}

              <div className="flex space-x-2 ml-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAvailabilitySidebarOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleSaveAvailability}
                  disabled={isCreating}
                >
                  {isCreating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {editingAvailabilityId ? "Update" : "Save"} Availability
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

// Appointment Card Component
interface AppointmentCardProps {
  appointment: AppointmentEvent;
  expanded: boolean;
}

function AppointmentCard({ appointment, expanded }: AppointmentCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-yellow-100 text-yellow-800";
      case "confirmed":
        return "bg-cyan-100 text-cyan-800";
      case "in-progress":
        return "bg-purple-100 text-purple-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      case "no-show":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">{appointment.type}</h4>
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                appointment.status
              )}`}
            >
              {appointment.status}
            </span>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>
                {moment(appointment.start).format("h:mm A")} -{" "}
                {moment(appointment.end).format("h:mm A")}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span>Patient: {appointment.patientName}</span>
            </div>

            <div>
              <span className="text-muted-foreground">Duration: </span>
              <span>{appointment.duration} minutes</span>
            </div>

            {appointment.notes && (
              <div>
                <span className="text-muted-foreground">Notes: </span>
                <span className="text-sm">{appointment.notes}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
