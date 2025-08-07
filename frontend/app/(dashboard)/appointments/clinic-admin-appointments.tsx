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
import AppointmentDetail from "./appointment-detail/page";
import { AppointmentsSkeleton } from "@/components/ui/skeleton-loader";
import { ButtonLink } from "@/components/navigation/OptimizedLink";
import { AppointmentNavigation } from "@/components/navigation/InnerNavigation";



export default function AppointmentsPage() {
  // Inject calendar styles using extracted utility
  React.useEffect(() => {
    injectCalendarStyles();
    return () => {
      removeCalendarStyles();
    };
  }, []);
  const router = useRouter();
  const clinicId = useAppSelector((state: any) => state.auth?.user?.clinicId);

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

  // Block on clinic ID availability and critical appointments data
  if (!clinicId || isLoadingAppointments) {
    return <AppointmentsSkeleton />;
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
          <ButtonLink
            href="/appointments/new"
            variant="primary"
            size="lg"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            New Appointment
          </ButtonLink>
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
