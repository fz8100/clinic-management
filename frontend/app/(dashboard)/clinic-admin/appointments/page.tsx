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

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import BlockCard from "@/components/ui/block-card";
import {
  CalendarDaysIcon,
  CalendarIcon,
  UsersIcon,
  UserPlusIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import AppointmentDetail from "./appoinment-detail/page";
import { Appointment } from "./types";

// Setup the localizer for react-big-calendar with 24-hour format
const localizer = momentLocalizer(moment);

// Define 24-hour time formats
const formats = {
  timeGutterFormat: "HH:mm",
  eventTimeRangeFormat: (
    { start, end }: { start: Date; end: Date },
    culture: string | undefined,
    localizer: any
  ) =>
    localizer.format(start, "HH:mm", culture) +
    " - " +
    localizer.format(end, "HH:mm", culture),
  dayHeaderFormat: "dddd MMM DD",
  dayRangeHeaderFormat: (
    { start, end }: { start: Date; end: Date },
    culture: string | undefined,
    localizer: any
  ) =>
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
}

interface AvailabilityEvent extends Event {
  id: string;
  type: "availability";
  staffId: string;
  staffName: string;
  isAvailable: boolean;
}

export default function AppointmentsPage() {
  const router = useRouter();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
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
      { skip: !clinicId }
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
      { skip: !clinicId }
    );

  // Filter staff members only
  const staffMembers = useMemo(() => {
    return staffData?.users?.filter((user) => user.role === "staff") || [];
  }, [staffData]);

  const getExactTime = (startDate: Date, endDate: Date) => {
    // Format time display for month view
    const startTime = moment(startDate).format("HH:mm");
    const endTime = moment(endDate).format("HH:mm");
    return {
      startTime: startTime + " " + startDate.toLocaleString().slice(-2),
      endTime: endTime + " " + endDate.toLocaleString().slice(-2),
    };
  };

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

      const appointmentTime = getExactTime(startDate, endDate);

      return {
        id: appointment.appointmentId,
        appointmentId: appointment.appointmentId,
        title: `${
          currentView === "month"
            ? appointmentTime.startTime +
              " - " +
              appointmentTime.endTime +
              " - " +
              staffInitials +
              "."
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

  // Event style getter
  const eventStyleGetter = useCallback(
    (event: AppointmentEvent | AvailabilityEvent) => {
      let calendarClassName = "";

      if ("type" in event && event.type === "availability") {
        const availEvent = event as AvailabilityEvent;
        calendarClassName = availEvent.isAvailable
          ? "bg-green-100 border-solid border-green-300 text-green-800 text-xs rounded-md px-2 py-1 w-full left-0"
          : "bg-red-100 border border-red-300 text-red-800 text-xs rounded-md px-2 py-1";
        return calendarClassName;
      } else {
        const appointmentEvent = event as AppointmentEvent;
        calendarClassName = "border text-xs rounded-md px-2 py-1 !left-0";
        switch (appointmentEvent.status) {
          case "scheduled":
            calendarClassName +=
              " bg-yellow-100 border-yellow-300 text-yellow-800";
            break;
          case "confirmed":
            calendarClassName += " bg-blue-100 border-blue-300 text-blue-800";
            break;
          case "in-progress":
            calendarClassName +=
              " bg-purple-100 border-purple-300 text-purple-800";
            break;
          case "completed":
            calendarClassName += " bg-gray-100 border-gray-300 text-gray-500";
            break;
          case "cancelled":
            calendarClassName += " bg-red-100 border-red-300 text-red-800";
            break;
          case "no-show":
            calendarClassName += " bg-gray-100 border-gray-300 text-gray-800";
            break;
        }
      }

      return calendarClassName;
    },
    []
  );

  const handleSelectEvent = (
    event: Event,
    e: React.SyntheticEvent<HTMLElement, globalThis.Event>
  ) => {
    // Cast to AppointmentEvent or AvailabilityEvent as needed
    if ("appointmentId" in event) {
      const selectedAppointment = appointmentsData?.appointments?.find(
        (apt) => apt.appointmentId === (event as AppointmentEvent).appointmentId
      );
      console.log("Selected appointment:", event);
      setSelectedAppointment(selectedAppointment);
      setViewSidebarOpen(true);
    }
  };

  const handleSelectSlot = (slotInfo: { start: Date; end: Date }) => {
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
          onShowMore();
        }}
        className="text-xs text-blue-600 hover:text-blue-800 underline mt-1 block w-full text-left"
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
          <span className="text-sm font-medium text-gray-700">{label}</span>
        ),
        event: ({ event }: { event: Event }) => (
          <div className="text-xs">{(event as any).title}</div>
        ),
      },
    }),
    []
  );

  if (isLoadingStaff || isLoadingAppointments || isLoadingAvailability) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">
            Loading appointments...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">
            Appointments Calendar
          </h2>
          <p className="text-gray-500 mt-1">
            Manage clinic appointments and staff availability
          </p>
        </div>
        <button
          className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold flex items-center shadow-md hover:bg-blue-700 transition duration-300"
          onClick={() => router.push("/clinic-admin/appointments/new")}
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          New Appointment
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <BlockCard
          heading="Total Appointments"
          value={appointmentEvents.length}
          icon={CalendarDaysIcon}
          color="bg-blue-500"
        />
        <BlockCard
          heading="Today's Appointments"
          value={
            appointmentEvents.filter((apt) =>
              moment(apt.start).isSame(moment(), "day")
            ).length
          }
          subText="Scheduled for today"
          icon={CalendarIcon}
          color="bg-indigo-500"
        />
        <BlockCard
          heading="Active Staff"
          value={staffMembers.length}
          subText="Available for appointments"
          icon={UsersIcon}
          color="bg-green-500"
        />
        <BlockCard
          heading="Confirmed Today"
          color="bg-yellow-500"
          value={
            appointmentEvents.filter(
              (apt) =>
                moment(apt.start).isSame(moment(), "day") &&
                apt.status === "confirmed"
            ).length
          }
          subText="Ready to proceed"
          icon={UserPlusIcon}
        />
      </div>
      {/* Controls */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center bg-white border border-gray-200 rounded-lg px-4 py-2">
          <UsersIcon className="h-4 w-4 text-gray-600 mr-2" />
          <select
            className="bg-white border-none text-gray-800 font-medium focus:outline-none"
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
        <div className="flex items-center space-x-6 text-sm text-gray-600">
          <div className="flex items-center">
            <span className="h-3 w-3 rounded-full bg-yellow-400 mr-2"></span>{" "}
            Scheduled
          </div>
          <div className="flex items-center">
            <span className="h-3 w-3 rounded-full bg-blue-500 mr-2"></span>{" "}
            Confirmed
          </div>
          <div className="flex items-center">
            <span className="h-3 w-3 rounded-full bg-green-500 mr-2"></span>{" "}
            Available
          </div>
          <div className="flex items-center">
            <span className="h-3 w-3 rounded-full bg-red-500 mr-2"></span> Busy
          </div>
        </div>
      </div>
      {/* Calendar */}
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <button
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100"
              onClick={() => setCurrentDate(new Date())}
            >
              Today
            </button>
            <button
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100"
              onClick={() =>
                setCurrentDate(
                  moment(currentDate)
                    .subtract(1, currentView === "day" ? "day" : "month")
                    .toDate()
                )
              }
            >
              Back
            </button>
            <button
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100"
              onClick={() =>
                setCurrentDate(
                  moment(currentDate)
                    .add(1, currentView === "day" ? "day" : "month")
                    .toDate()
                )
              }
            >
              Next
            </button>
          </div>
          <h3 className="text-xl font-semibold text-gray-800">
            {moment(currentDate).format("MMMM YYYY")}
          </h3>
          <div className="flex items-center border border-gray-300 rounded-lg">
            <button
              className={`px-4 py-2 font-semibold rounded-l-lg ${
                currentView === "month"
                  ? "bg-gray-200 text-gray-800"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
              onClick={() => setCurrentView("month")}
            >
              Month
            </button>
            <button
              className={`px-4 py-2 ${
                currentView === "week"
                  ? "bg-gray-200 text-gray-800"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
              onClick={() => setCurrentView("week")}
            >
              Week
            </button>
            <button
              className={`px-4 py-2 rounded-r-lg ${
                currentView === "day"
                  ? "bg-gray-200 text-gray-800"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
              onClick={() => setCurrentView("day")}
            >
              Day
            </button>
          </div>
        </div>
        <div style={{ overflow: "hidden" }}>
          <Calendar
            localizer={localizer}
            events={allEvents}
            startAccessor="start"
            endAccessor="end"
            style={{ height: "100%", minHeight: "600px" }}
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
            timeslots={2}
            min={new Date(2024, 0, 1, 0, 0)} // 12:00 AM (midnight)
            max={new Date(2024, 0, 1, 23, 59)} // 11:59 PM
            views={["month", "week", "day"]}
            toolbar={false}
            components={components}
            popup={false}
            showMultiDayTimes
            // Assign custom className to events using eventPropGetter
            eventPropGetter={(event) => {
              const className = eventStyleGetter(
                event as AppointmentEvent | AvailabilityEvent
              );
              return { className };
            }}
          />
        </div>
      </div>
      <AppointmentDetail
        viewSidebarOpen={viewSidebarOpen}
        setViewSidebarOpen={setViewSidebarOpen}
        appointment={selectedAppointment || undefined}
      />
    </div>
  );
}
