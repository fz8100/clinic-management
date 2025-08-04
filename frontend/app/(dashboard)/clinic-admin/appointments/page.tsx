"use client";

import React, { useState, useMemo, useCallback } from "react";
import { View } from "react-big-calendar";
import moment from "moment";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import { useCalendarData } from "./hooks/useCalendarData";
import { AppointmentEvent, AvailabilityEvent, CalendarEvent, Appointment } from "./types";
import { injectCalendarStyles, removeCalendarStyles } from "./styles/calendarStyles";
import { CalendarWrapper } from "./components/calendar/CalendarWrapper";
import { CalendarToolbar } from "./components/calendar/CalendarToolbar";
import { CalendarLegend } from "./components/calendar/CalendarLegend";
import { calculateDateRange, createEventHandlers } from "./utils/calendarHelpers";

import { PlusIcon } from "@heroicons/react/24/outline";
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
import AppointmentDetail from "./appoinment-detail/page";



export default function AppointmentsPage() {
  // Inject calendar styles using extracted utility
  React.useEffect(() => {
    injectCalendarStyles();
    return () => {
      removeCalendarStyles();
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

  // Calculate date range for queries using helper
  const dateRange = useMemo(() => 
    calculateDateRange(currentDate, currentView), 
    [currentDate, currentView]
  );

  // Use the extracted calendar data hook
  const {
    appointmentEvents,
    allEvents,
    staffMembers,
    appointmentsData,
    hasNoData,
    isLoadingStaff,
    isLoadingAppointments,
    isLoadingAvailability,
  } = useCalendarData({
    clinicId,
    dateRange,
    selectedStaff,
    currentView,
  });



  

  // Create event handlers using extracted helper
  const { handleSelectEvent, handleSelectSlot, handleShowMore: helperHandleShowMore } = useMemo(
    () => createEventHandlers(
      router,
      appointmentsData,
      setSelectedAppointment,
      setViewSidebarOpen,
      selectedStaff
    ),
    [router, appointmentsData, selectedStaff]
  );


  // Use the extracted handleShowMore function
  const handleShowMore = helperHandleShowMore;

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
          <CalendarToolbar
          currentView={currentView}
          currentDate={currentDate}
          appointmentEvents={appointmentEvents}
          selectedStaff={selectedStaff}
          staffMembers={staffMembers}
          onViewChange={setCurrentView}
          onDateChange={setCurrentDate}
          onStaffChange={setSelectedStaff}
        />
          <CalendarLegend />

          <CalendarWrapper
            currentView={currentView}
            currentDate={currentDate}
            allEvents={allEvents}
            staffMembers={staffMembers}
            hasNoData={hasNoData}
            onSelectEvent={handleSelectEvent}
            onSelectSlot={handleSelectSlot}
            onShowMore={handleShowMore}
            onViewChange={setCurrentView}
            onNavigate={setCurrentDate}
          />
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
