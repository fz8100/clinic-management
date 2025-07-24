"use client";

import React, { useState, useMemo, useCallback } from "react";
import { Calendar, momentLocalizer, Event, View } from "react-big-calendar";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

// Setup the localizer for react-big-calendar
const localizer = momentLocalizer(moment);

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

      return {
        id: appointment.appointmentId,
        appointmentId: appointment.appointmentId,
        title: `${appointment.type} - ${staffName}`,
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
  }, [appointmentsData, staffMembers]);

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
      let backgroundColor = "#3174ad";
      let borderColor = "#3174ad";

      if ("type" in event && event.type === "availability") {
        const availEvent = event as AvailabilityEvent;
        backgroundColor = availEvent.isAvailable ? "#22c55e" : "#ef4444";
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
      } else {
        const appointmentEvent = event as AppointmentEvent;
        switch (appointmentEvent.status) {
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
    []
  );

  const handleSelectEvent = (event: AppointmentEvent | AvailabilityEvent) => {
    if ("appointmentId" in event) {
      // Handle appointment click
      console.log("Selected appointment:", event);
      // You could open a modal or navigate to appointment details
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
    <div>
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
        <div style={{ height: "600px" }}>
          <Calendar
            localizer={localizer}
            events={allEvents}
            startAccessor="start"
            endAccessor="end"
            style={{ height: "100%" }}
            onSelectEvent={handleSelectEvent}
            onSelectSlot={handleSelectSlot}
            selectable
            view={currentView}
            onView={setCurrentView}
            date={currentDate}
            onNavigate={setCurrentDate}
            eventPropGetter={eventStyleGetter}
            step={15}
            timeslots={4}
            min={new Date(2024, 0, 1, 8, 0)} // 8:00 AM
            max={new Date(2024, 0, 1, 20, 0)} // 8:00 PM
            views={["month", "week", "day"]}
            toolbar={false}
          />
        </div>
      </div>
    </div>
  );
}
