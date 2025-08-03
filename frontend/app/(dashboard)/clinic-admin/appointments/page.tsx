"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  Calendar,
  momentLocalizer,
  Event,
  View,
  Components,
} from "react-big-calendar";
import moment from "moment";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetStaffAvailabilityQuery } from "@/store/api/staffAvailabilityApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";

import BlockCard from "@/components/ui/block-card";
import {
  CalendarDaysIcon,
  CalendarIcon,
  UsersIcon,
  UserPlusIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import {
  Calendar as CalendarIconLucide,
  Clock,
  Users,
  Activity,
} from "lucide-react";
import {
  ModernPageHeader,
  ModernSectionCard,
  ModernStatsCard,
} from "@/components/ui/modern/ModernComponents";
import { designSystem, getColorScheme } from "@/lib/designSystem";
import AppointmentDetail from "./appoinment-detail/page";
import { Appointment } from "./types";

// Setup the localizer for react-big-calendar with 24-hour format
const localizer = momentLocalizer(moment);

// Define 12-hour time formats for better UX
const formats = {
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

interface AppointmentEvent extends Event {
  id: string;
  appointmentId: string;
  patientName: string;
  staffName: string;
  type: string;
  status: string;
  duration: number;
  notes?: string;
}

interface AvailabilityEvent extends Event {
  id: string;
  type: "availability";
  staffId: string;
  staffName: string;
  isAvailable: boolean;
}

// Enhanced calendar CSS injected once
let calendarStylesInjected = false;

export default function AppointmentsPage() {
  // Add custom CSS for enhanced calendar styling (optimized to run only once)
  React.useEffect(() => {
    if (calendarStylesInjected) return;

    const style = document.createElement("style");
    style.id = "rbc-calendar-styles";
    style.textContent = `
      /* Enhanced calendar styling */
      .rbc-calendar {
        background: transparent;
      }
      
      /* Week view enhancements */
      .rbc-time-view .rbc-time-gutter-col {
        background: linear-gradient(to bottom, #f8fafc, #f1f5f9);
        border-right: 2px solid #e2e8f0;
      }
      
      .rbc-time-view .rbc-time-content {
        background: white;
      }
      
      .rbc-time-view .rbc-day-slot .rbc-time-slot {
        border-bottom: 1px solid #f1f5f9;
        transition: background-color 0.2s ease;
      }
      
      .rbc-time-view .rbc-day-slot .rbc-time-slot:hover {
        background-color: #f8fafc;
      }
      
      /* Day view enhancements */
      .rbc-day-view .rbc-time-gutter-col {
        background: linear-gradient(to bottom, #f0fdfa, #ecfdf5);
        border-right: 2px solid #d1fae5;
      }
      
      /* Time slots hover effects */
      .rbc-day-slot .rbc-time-slot {
        transition: all 0.2s ease;
        cursor: pointer;
      }
      
      .rbc-day-slot .rbc-time-slot:hover {
        background-color: rgba(16, 185, 129, 0.05);
        transform: scale(1.01);
      }
      
      /* Event hover effects */
      .rbc-event {
        cursor: pointer;
        transition: all 0.2s ease-in-out !important;
      }
      
      .rbc-event:hover {
        transform: translateY(-1px) !important;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
        z-index: 10 !important;
      }
      
      /* Header styling */
      .rbc-header {
        padding: 8px;
        font-weight: 600;
        background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
        border-bottom: 2px solid #e2e8f0;
      }
      
      /* Today highlight */
      .rbc-today {
        background-color: rgba(59, 130, 246, 0.05) !important;
      }
      
      /* Month view improvements */
      .rbc-month-view .rbc-day-bg.rbc-off-range-bg {
        background-color: #f9fafb;
      }
      
      .rbc-month-view .rbc-day-bg:hover {
        background-color: #f3f4f6;
        transition: background-color 0.2s ease;
      }

      
      /* Current time indicator for day/week views */
      .rbc-current-time-indicator {
        background-color: #ef4444;
        height: 2px;
        box-shadow: 0 1px 3px rgba(239, 68, 68, 0.3);
      }
      
      /* Selection highlighting */
      .rbc-selected {
        background-color: rgba(59, 130, 246, 0.1) !important;
        border: 2px solid #3b82f6 !important;
      }
      
      /* Time gutter styling for 12-hour format */
      .rbc-time-gutter .rbc-timeslot-group {
        border-bottom: 1px solid #e5e7eb;
      }
      
      .rbc-time-view .rbc-time-gutter .rbc-time-slot {
        color: #6b7280;
        font-size: 11px;
        font-weight: 600;
        text-align: right;
        padding-right: 8px;
      }
      
      /* Enhance AM/PM visibility */
      .rbc-time-view .rbc-time-gutter .rbc-time-slot:nth-child(odd) {
        color: #374151;
        font-weight: 700;
      }
      
      /* Improve full 24-hour view readability */
      .rbc-time-view .rbc-time-content {
        border-left: 2px solid #e5e7eb;
      }
      
      /* Better hour indicators for full 24-hour view */
      .rbc-time-view .rbc-time-gutter {
        background: linear-gradient(to bottom, #fafafa, #f3f4f6);
        width: 80px;
        min-width: 80px;
      }
      
      /* Enhanced full height calendar container */
      .rbc-time-view {
        min-height: 1200px;
      }
      
      /* Day view specific enhancements */
      .rbc-day-view {
        min-height: 1200px;
      }
      
      .rbc-day-view .rbc-time-content {
        min-height: 1200px;
      }
      
      /* Week view specific enhancements */
      .rbc-week-view {
        min-height: 1000px;
      }
      
      .rbc-week-view .rbc-time-content {
        min-height: 1000px;
      }
      
      /* Improve scroll behavior for full 24-hour view */
      .rbc-time-view .rbc-time-content {
        overflow-y: auto;
        max-height: 100vh;
      }
      
      /* Special styling for late night/early morning hours */
      .rbc-time-view .rbc-time-gutter .rbc-time-slot:first-child,
      .rbc-time-view .rbc-time-gutter .rbc-time-slot:last-child {
        background-color: #f8fafc;
        font-weight: 700;
        color: #1e293b;
      }
    `;

    document.head.appendChild(style);
    calendarStylesInjected = true;

    return () => {
      // Only remove if this component injected it
      const existingStyle = document.getElementById("rbc-calendar-styles");
      if (existingStyle) {
        document.head.removeChild(existingStyle);
        calendarStylesInjected = false;
      }
    };
  }, []);
  const router = useRouter();
  const clinicId = useAppSelector(selectUserClinic);

  const [selectedStaff, setSelectedStaff] = useState<string>("all");
  const [currentView, setCurrentView] = useState<View>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedAppointment, setSelectedAppointment] = useState<
    undefined | Appointment
  >(undefined);
  const [viewSidebarOpen, setViewSidebarOpen] = useState(false);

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

  // Fetch data - moved before conditional return
  const { data: staffData, isLoading: isLoadingStaff } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    { skip: !clinicId }
  );

  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery(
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
        // Refetch when date range changes
        refetchOnMountOrArgChange: true,
        // Force refetch when parameters change
        refetchOnReconnect: true,
      }
    );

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
        // Refetch when date range changes
        refetchOnMountOrArgChange: true,
        // Force refetch when parameters change
        refetchOnReconnect: true,
      }
    );

  // Filter staff members only
  const staffMembers = useMemo(() => {
    return staffData?.users?.filter((user) => user.role === "staff") || [];
  }, [staffData]);

  // Process appointments into calendar events
  const appointmentEvents: AppointmentEvent[] = useMemo(() => {
    if (!appointmentsData?.appointments) return [];

    return appointmentsData.appointments.map((appointment) => {
      const startDate = new Date(appointment.appointmentDate);
      const endDate = new Date(
        startDate.getTime() + appointment.duration * 60000
      );

      const staff = staffMembers.find((s) => s.userId === appointment.staffId);
      const staffName = staff
        ? `${staff.firstName} ${staff.lastName}`
        : "Unknown Staff";

      // Get staff initials from firstname
      const staffInitials = staff?.firstName
        ? staff.firstName.charAt(0).toUpperCase()
        : "?";

      // Use reliable moment formatting for times
      const startTimeStr = moment(startDate).format("h:mm A");
      const endTimeStr = moment(endDate).format("h:mm A");

      return {
        id: appointment.appointmentId,
        appointmentId: appointment.appointmentId,
        title: `${
          currentView === "month"
            ? startTimeStr + " - " + endTimeStr + " - " + staffInitials + "."
            : staffInitials
        } ${staff?.lastName}`,
        start: startDate,
        end: endDate,
        patientName: appointment.patientId, // In real app, you'd fetch patient data
        staffName,
        type: appointment.type,
        status: appointment.status,
        duration: appointment.duration,
        notes: appointment.notes,
      };
    });
  }, [appointmentsData, staffMembers, currentView]);

  // Process availability into calendar events
  const availabilityEvents: AvailabilityEvent[] = useMemo(() => {
    if (!availabilityData?.availability || currentView !== "day") return [];

    const events: AvailabilityEvent[] = [];

    availabilityData.availability.forEach((availability) => {
      const staff = staffMembers.find((s) => s.userId === availability.staffId);
      const staffName = staff
        ? `${staff.firstName} ${staff.lastName}`
        : "Unknown Staff";

      availability.timeSlots.forEach((slot, index) => {
        const startDate = new Date(`${availability.date}T${slot.startTime}:00`);
        const endDate = new Date(`${availability.date}T${slot.endTime}:00`);

        events.push({
          id: `${availability.availabilityId}-${index}`,
          type: "availability",
          title: `${staffName} - ${slot.isAvailable ? "Available" : "Busy"}`,
          start: startDate,
          end: endDate,
          staffId: availability.staffId,
          staffName,
          isAvailable: slot.isAvailable,
        });
      });
    });

    return events;
  }, [availabilityData, staffMembers, currentView]);

  // Combine all events
  const allEvents = useMemo(() => {
    return [...appointmentEvents, ...availabilityEvents];
  }, [appointmentEvents, availabilityEvents]);

  // Check if we have any data to show
  const hasNoData =
    appointmentEvents.length === 0 && availabilityEvents.length === 0;

  // Event style getter with modern colors and improved visual hierarchy
  const eventStyleGetter = useCallback(
    (event: AppointmentEvent | AvailabilityEvent) => {
      let styles: any = {
        border: "none",
        borderRadius: currentView === "day" ? "8px" : "6px",
        fontSize: currentView === "day" ? "13px" : "11px",
        padding: currentView === "day" ? "8px" : "4px",
        fontWeight: "500",
        boxShadow:
          currentView === "day"
            ? "0 2px 4px rgba(0,0,0,0.1)"
            : "0 1px 2px rgba(0,0,0,0.1)",
        transition: "all 0.2s ease-in-out",
      };

      if ("type" in event && event.type === "availability") {
        const availEvent = event as AvailabilityEvent;
        if (availEvent.isAvailable) {
          styles = {
            ...styles,
            backgroundColor: "#dcfce7",
            borderLeft: "4px solid #16a34a",
            color: "#166534",
          };
        } else {
          styles = {
            ...styles,
            backgroundColor: "#fee2e2",
            borderLeft: "4px solid #dc2626",
            color: "#991b1b",
          };
        }
      } else {
        const appointmentEvent = event as AppointmentEvent;

        switch (appointmentEvent.status) {
          case "scheduled":
            styles = {
              ...styles,
              backgroundColor: "#fef3c7",
              borderLeft: "4px solid #f59e0b",
              color: "#92400e",
            };
            break;
          case "confirmed":
            styles = {
              ...styles,
              backgroundColor: "#dbeafe",
              borderLeft: "4px solid #3b82f6",
              color: "#1e40af",
            };
            break;
          case "in-progress":
            styles = {
              ...styles,
              backgroundColor: "#e9d5ff",
              borderLeft: "4px solid #8b5cf6",
              color: "#6b21a8",
            };
            break;
          case "completed":
            styles = {
              ...styles,
              backgroundColor: "#dcfce7",
              borderLeft: "4px solid #22c55e",
              color: "#15803d",
            };
            break;
          case "cancelled":
            styles = {
              ...styles,
              backgroundColor: "#fee2e2",
              borderLeft: "4px solid #ef4444",
              color: "#dc2626",
            };
            break;
          case "no-show":
            styles = {
              ...styles,
              backgroundColor: "#f3f4f6",
              borderLeft: "4px solid #6b7280",
              color: "#374151",
            };
            break;
          default:
            styles = {
              ...styles,
              backgroundColor: "#f3f4f6",
              borderLeft: "4px solid #6b7280",
              color: "#374151",
            };
        }
      }

      return { style: styles };
    },
    [currentView]
  );

  const handleSelectEvent = (
    event: Event,
    e: React.SyntheticEvent<HTMLElement, globalThis.Event>
  ) => {
    // Cast to AppointmentEvent or AvailabilityEvent as needed
    if ("appointmentId" in event) {
      const selectedAppointment = appointmentsData?.appointments?.find(
        (apt) => apt.appointmentId === (event as any).appointmentId
      );
      console.log("Selected appointment:", event);
      setSelectedAppointment(selectedAppointment as Appointment);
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

  // Custom component for showing more events link
  const CustomShowMore = ({
    count,
    date,
    onShowMore,
  }: {
    count: number;
    date: Date;
    onShowMore: () => void;
  }) => {
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          const dateStr = moment(date).format("YYYY-MM-DD");
          router.push(`/clinic-admin/appointments/daily?date=${dateStr}`);
        }}
        className="w-full text-xs font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 rounded px-2 py-1 mt-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      >
        +{count} more
      </button>
    );
  };

  // Handle show more events - override the popup behavior
  const handleShowMore = (events: any[], date: Date) => {
    const dateStr = moment(date).format("YYYY-MM-DD");
    router.push(`/clinic-admin/appointments/daily?date=${dateStr}`);
  };

  // Custom components for react-big-calendar
  const components: Components = useMemo(
    () => ({
      month: {
        dateHeader: ({ date, label }: { date: Date; label: string }) => (
          <div className="p-1">
            <span
              className={`text-sm font-semibold ${
                new Date(date).toDateString() === new Date().toDateString()
                  ? "text-blue-600 bg-blue-100 rounded-full w-6 h-6 flex items-center justify-center"
                  : "text-gray-700"
              }`}
            >
              {label}
            </span>
          </div>
        ),
        event: ({ event }: { event: Event }) => {
          const appointmentEvent = event as AppointmentEvent;
          const timeStr = new Date(appointmentEvent.start).toLocaleTimeString(
            "en-US",
            {
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            }
          );

          return (
            <div className="text-xs font-medium truncate flex items-center justify-between px-1">
              <span className="truncate flex-1">{timeStr}</span>
              <span className="text-[10px] opacity-75 ml-1">
                {appointmentEvent.staffName.charAt(0)}
              </span>
            </div>
          );
        },
        showMore: ({
          count,
          date,
          onShowMore,
        }: {
          count: number;
          date: Date;
          onShowMore: () => void;
        }) => (
          <CustomShowMore count={count} date={date} onShowMore={onShowMore} />
        ),
      },
      week: {
        header: ({ date, label }: { date: Date; label: string }) => (
          <div className="p-2 bg-gradient-to-b from-blue-50 to-indigo-50 rounded-t-lg border-b border-blue-200">
            <div className="text-center">
              <div className="text-xs font-medium text-blue-600 uppercase tracking-wide">
                {new Date(date).toLocaleDateString("en-US", {
                  weekday: "short",
                })}
              </div>
              <div
                className={`text-lg font-bold mt-1 ${
                  new Date(date).toDateString() === new Date().toDateString()
                    ? "text-blue-600 bg-blue-100 rounded-full w-8 h-8 flex items-center justify-center mx-auto"
                    : "text-gray-800"
                }`}
              >
                {new Date(date).getDate()}
              </div>
            </div>
          </div>
        ),
        event: ({ event }: { event: Event }) => {
          const appointmentEvent = event as AppointmentEvent;
          return (
            <div className="h-full w-full rounded-md p-1 shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="text-xs font-medium truncate">
                {appointmentEvent.patientName}
              </div>
              <div className="text-xs opacity-75 truncate">
                {appointmentEvent.type}
              </div>
              <div className="text-xs opacity-60">
                {appointmentEvent.staffName.split(" ")[0]}
              </div>
            </div>
          );
        },
      },
      day: {
        header: ({ date, label }: { date: Date; label: string }) => (
          <div className="p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-lg border border-emerald-200 mb-4">
            <div className="flex items-center justify-center">
              <div className="text-center">
                <div className="text-sm text-emerald-600 font-medium uppercase tracking-wide">
                  {new Date(date).toLocaleDateString("en-US", {
                    weekday: "long",
                  })}
                </div>
                <div className="text-2xl font-bold text-emerald-700 mt-1">
                  {new Date(date).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
              </div>
            </div>
          </div>
        ),
        event: ({ event }: { event: Event }) => {
          const appointmentEvent = event as AppointmentEvent;
          return (
            <div className="h-full w-full rounded-lg p-2 shadow-sm hover:shadow-lg transition-all duration-200 border-l-4">
              <div className="flex flex-col h-full">
                <div className="text-sm font-semibold truncate">
                  {appointmentEvent.patientName}
                </div>
                <div className="text-xs text-gray-600 truncate mt-1">
                  {appointmentEvent.type}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  Dr. {appointmentEvent.staffName.split(" ")[0]}
                </div>
                <div className="flex items-center mt-auto">
                  <div
                    className={`text-xs px-2 py-1 rounded-full font-medium ${
                      appointmentEvent.status === "confirmed"
                        ? "bg-green-100 text-green-700"
                        : appointmentEvent.status === "scheduled"
                        ? "bg-blue-100 text-blue-700"
                        : appointmentEvent.status === "completed"
                        ? "bg-gray-100 text-gray-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {appointmentEvent.status}
                  </div>
                </div>
              </div>
            </div>
          );
        },
      },
    }),
    []
  );

  if (isLoadingStaff || isLoadingAppointments || isLoadingAvailability) {
    return (
      <div className="space-y-6 p-6">
        {/* Header skeleton */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <div className="h-8 bg-gray-200 rounded-lg w-64 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded-lg w-96 mt-2 animate-pulse"></div>
          </div>
          <div className="h-10 bg-gray-200 rounded-lg w-32 animate-pulse"></div>
        </div>

        {/* Stats cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="bg-white p-6 rounded-xl border border-gray-200 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-16"></div>
                </div>
                <div className="h-12 w-12 bg-gray-200 rounded-lg"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Calendar skeleton */}
        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center space-x-3">
              <div className="h-10 bg-gray-200 rounded-lg w-16 animate-pulse"></div>
              <div className="flex items-center space-x-1">
                <div className="h-10 bg-gray-200 rounded-lg w-10 animate-pulse"></div>
                <div className="h-10 bg-gray-200 rounded-lg w-10 animate-pulse"></div>
              </div>
            </div>
            <div className="h-8 bg-gray-200 rounded-lg w-48 animate-pulse"></div>
            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              <div className="h-8 bg-gray-200 rounded-md w-16 animate-pulse mr-1"></div>
              <div className="h-8 bg-gray-200 rounded-md w-16 animate-pulse mr-1"></div>
              <div className="h-8 bg-gray-200 rounded-md w-16 animate-pulse"></div>
            </div>
          </div>
          <div className="h-96 bg-gray-100 rounded-lg animate-pulse flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-lg font-medium text-gray-600">
                Loading calendar data...
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Preparing appointments and availability information
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title="Appointments Calendar"
        description="Manage clinic appointments and staff availability with our comprehensive scheduling system"
        icon={CalendarIconLucide}
        variant="primary"
        stats={[
          { label: "Total Appointments", value: appointmentEvents.length },
          {
            label: "Today's Appointments",
            value: appointmentEvents.filter((apt) =>
              moment(apt.start).isSame(moment(), "day")
            ).length,
          },
        ]}
        actions={
          <button
            className="bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
            onClick={() => router.push("/clinic-admin/appointments/new")}
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            New Appointment
          </button>
        }
      />

      {/* Modern Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6">
        <ModernStatsCard
          title="Total Appointments"
          value={appointmentEvents.length}
          description="All scheduled appointments"
          icon={CalendarIconLucide}
          variant="primary"
          trend={{
            value:
              appointmentEvents.length > 0
                ? `${Math.round(
                    (appointmentEvents.filter((apt) =>
                      moment(apt.start).isAfter(moment())
                    ).length /
                      appointmentEvents.length) *
                      100
                  )}% upcoming`
                : "No data",
            isPositive: true,
          }}
        />
        <ModernStatsCard
          title="Today's Schedule"
          value={
            appointmentEvents.filter((apt) =>
              moment(apt.start).isSame(moment(), "day")
            ).length
          }
          description="Scheduled for today"
          icon={Clock}
          variant="success"
          trend={{
            value: `${
              appointmentEvents.filter(
                (apt) =>
                  moment(apt.start).isSame(moment(), "day") &&
                  apt.status === "confirmed"
              ).length
            } confirmed`,
            isPositive: true,
          }}
        />
        <ModernStatsCard
          title="Active Staff"
          value={staffMembers.length}
          description="Available for appointments"
          icon={Users}
          variant="info"
        />
        <ModernStatsCard
          title="Completion Rate"
          value={`${
            appointmentEvents.length > 0
              ? Math.round(
                  (appointmentEvents.filter((apt) => apt.status === "completed")
                    .length /
                    appointmentEvents.length) *
                    100
                )
              : 0
          }%`}
          description="Successfully completed"
          icon={Activity}
          variant="warning"
          trend={{
            value: `${
              appointmentEvents.filter((apt) => apt.status === "completed")
                .length
            } completed`,
            isPositive: true,
          }}
        />
      </div>
      {/* Modern Calendar Section */}
      <ModernSectionCard
        title="Appointment Calendar"
        icon={CalendarIconLucide}
        variant="primary"
        actions={
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center bg-white border border-gray-200 rounded-lg px-4 py-2 shadow-sm">
              <Users className="h-4 w-4 text-gray-600 mr-2" />
              <select
                className="bg-white border-none text-gray-800 font-medium focus:outline-none text-sm"
                value={selectedStaff}
                onChange={(e) => setSelectedStaff(e.target.value)}
              >
                <option value="all">All Staff</option>
                {staffMembers.map((staff) => (
                  <option key={staff.userId} value={staff.userId}>
                    {staff.firstName} {staff.lastName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center space-x-3">
              <button
                className="px-4 py-2 bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl text-blue-700 hover:from-blue-100 hover:to-blue-200 transition-all duration-200 font-medium shadow-sm"
                onClick={() => setCurrentDate(new Date())}
              >
                Today
              </button>
              <div className="flex items-center space-x-1">
                <button
                  className="px-3 py-2 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow-md"
                  onClick={() =>
                    setCurrentDate(
                      moment(currentDate)
                        .subtract(
                          1,
                          currentView === "day"
                            ? "day"
                            : currentView === "week"
                            ? "week"
                            : "month"
                        )
                        .toDate()
                    )
                  }
                >
                  ←
                </button>
                <button
                  className="px-3 py-2 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow-md"
                  onClick={() =>
                    setCurrentDate(
                      moment(currentDate)
                        .add(
                          1,
                          currentView === "day"
                            ? "day"
                            : currentView === "week"
                            ? "week"
                            : "month"
                        )
                        .toDate()
                    )
                  }
                >
                  →
                </button>
              </div>
            </div>
            <div className="text-center flex-1">
              <h3 className="text-lg md:text-xl font-bold text-gray-800">
                {currentView === "day"
                  ? moment(currentDate).format("dddd, MMMM D, YYYY")
                  : currentView === "week"
                  ? `${moment(currentDate)
                      .startOf("week")
                      .format("MMM D")} - ${moment(currentDate)
                      .endOf("week")
                      .format("MMM D, YYYY")}`
                  : moment(currentDate).format("MMMM YYYY")}
              </h3>
              <div className="text-sm text-gray-500 mt-1">
                {currentView === "month" &&
                  `${appointmentEvents.length} appointments this month`}
                {currentView === "week" &&
                  `${
                    appointmentEvents.filter((apt) =>
                      moment(apt.start).isSame(currentDate, "week")
                    ).length
                  } appointments this week`}
                {currentView === "day" &&
                  `${
                    appointmentEvents.filter((apt) =>
                      moment(apt.start).isSame(currentDate, "day")
                    ).length
                  } appointments today`}
              </div>
            </div>
            <div className="flex items-center bg-gray-50 rounded-xl p-1 border border-gray-200 shadow-sm">
              <button
                className={`px-3 md:px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  currentView === "month"
                    ? "bg-white text-blue-600 shadow-sm border border-blue-200"
                    : "text-gray-600 hover:text-gray-800 hover:bg-gray-100"
                }`}
                onClick={() => setCurrentView("month")}
              >
                Month
              </button>
              <button
                className={`px-3 md:px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  currentView === "week"
                    ? "bg-white text-blue-600 shadow-sm border border-blue-200"
                    : "text-gray-600 hover:text-gray-800 hover:bg-gray-100"
                }`}
                onClick={() => setCurrentView("week")}
              >
                Week
              </button>
              <button
                className={`px-3 md:px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  currentView === "day"
                    ? "bg-white text-emerald-600 shadow-sm border border-emerald-200"
                    : "text-gray-600 hover:text-gray-800 hover:bg-gray-100"
                }`}
                onClick={() => setCurrentView("day")}
              >
                Day
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600">
            <div className="flex items-center">
              <span className="h-2 w-2 rounded-full bg-yellow-400 mr-1.5"></span>
              Scheduled
            </div>
            <div className="flex items-center">
              <span className="h-2 w-2 rounded-full bg-blue-500 mr-1.5"></span>
              Confirmed
            </div>
            <div className="flex items-center">
              <span className="h-2 w-2 rounded-full bg-green-500 mr-1.5"></span>
              Available
            </div>
            <div className="flex items-center">
              <span className="h-2 w-2 rounded-full bg-red-500 mr-1.5"></span>
              Busy
            </div>
          </div>

          <div
            className={`rounded-xl overflow-hidden border relative shadow-sm ${
              currentView === "week"
                ? "border-blue-200 bg-gradient-to-b from-blue-50/30 to-white"
                : currentView === "day"
                ? "border-emerald-200 bg-gradient-to-b from-emerald-50/30 to-white"
                : "border-gray-200"
            }`}
            style={{
              minHeight:
                currentView === "day"
                  ? "1200px"
                  : currentView === "week"
                  ? "1000px"
                  : "600px",
            }}
          >
            <Calendar
              localizer={localizer}
              events={allEvents}
              startAccessor="start"
              endAccessor="end"
              style={{
                height: "100%",
                minHeight:
                  currentView === "day"
                    ? "1200px"
                    : currentView === "week"
                    ? "1000px"
                    : "600px",
              }}
              className="custom-calendar"
              onSelectEvent={handleSelectEvent}
              onSelectSlot={handleSelectSlot}
              onShowMore={handleShowMore}
              selectable
              view={currentView}
              onView={setCurrentView}
              date={currentDate}
              onNavigate={setCurrentDate}
              formats={formats}
              step={15}
              timeslots={4}
              min={new Date(2024, 0, 1, 0, 0)} // 12:00 AM (midnight)
              max={new Date(2024, 0, 1, 23, 59)} // 11:59 PM
              views={["month", "week", "day"]}
              toolbar={false}
              components={components}
              popup={false}
              showMultiDayTimes
              popupOffset={30}
              // Assign custom styles to events using eventPropGetter
              eventPropGetter={(event) => {
                return eventStyleGetter(
                  event as AppointmentEvent | AvailabilityEvent
                );
              }}
            />

            {/* Modern Empty state overlay */}
            {hasNoData && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/90 backdrop-blur-sm rounded-xl">
                <div className="text-center p-8">
                  <div className="inline-flex p-4 rounded-full bg-blue-100 mb-6">
                    <CalendarIcon className="h-16 w-16 text-blue-500" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    No appointments scheduled
                  </h3>
                  <p className="text-gray-600 mb-8 max-w-md">
                    {currentView === "day"
                      ? "There are no appointments or availability slots for this day."
                      : currentView === "week"
                      ? "There are no appointments or availability slots for this week."
                      : "There are no appointments or availability slots for this month."}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <button
                      className="px-6 py-3 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all duration-200 flex items-center gap-2 shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                      onClick={() =>
                        router.push("/clinic-admin/appointments/new")
                      }
                    >
                      <PlusIcon className="h-4 w-4" />
                      Schedule Appointment
                    </button>
                    <button
                      className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow-md"
                      onClick={() =>
                        router.push("/clinic-admin/staff/availability")
                      }
                    >
                      Manage Availability
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </ModernSectionCard>
      <AppointmentDetail
        viewSidebarOpen={viewSidebarOpen}
        setViewSidebarOpen={setViewSidebarOpen}
        appointment={selectedAppointment || undefined}
      />
    </div>
  );
}
