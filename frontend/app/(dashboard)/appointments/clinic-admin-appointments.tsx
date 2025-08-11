"use client";

import React, { useState, useMemo, useCallback } from "react";
import { View } from "react-big-calendar";
import moment from "moment";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/hooks/useTranslation";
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
import AppointmentDetail from "./components/AppointmentDetail";
import { AppointmentsSkeleton } from "@/components/ui/skeleton-loader";
import { ButtonLink } from "@/components/navigation/OptimizedLink";
import { AppointmentNavigation } from "@/components/navigation/InnerNavigation";



export default function AppointmentsPage() {
  const { t } = useTranslation();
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

  // Show UI immediately, don't block on data loading
  if (!clinicId) {
    return <AppointmentsSkeleton />;
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title={t('APPOINTMENTS.APPOINTMENTS_CALENDAR')}
        description={t('APPOINTMENTS.APPOINTMENTS_DESCRIPTION')}
        icon={CalendarIconLucide}
        variant="primary"
        stats={[
          { label: t('APPOINTMENTS.TOTAL'), value: appointmentEvents.length },
          {
            label: t('APPOINTMENTS.TODAY_SCHEDULED'),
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
            {t('APPOINTMENTS.NEW')}
          </ButtonLink>
        }
      />

      {/* Modern Statistics Cards - Show with loading states */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6">
        <ModernStatsCard
          title={t('APPOINTMENTS.TOTAL')}
          value={isLoadingAppointments ? "..." : appointmentEvents.length}
          description={t('APPOINTMENTS.ALL_SCHEDULED')}
          icon={CalendarIconLucide}
          variant="primary"
          loading={isLoadingAppointments}
          trend={!isLoadingAppointments && appointmentEvents.length > 0 ? {
            value: `${Math.round(
              (appointmentEvents.filter((apt) =>
                moment(apt.start).isAfter(moment())
              ).length /
                appointmentEvents.length) *
                100
            )}% upcoming`,
            isPositive: true,
          } : undefined}
        />
        <ModernStatsCard
          title={t('APPOINTMENTS.TODAY_SCHEDULE')}
          value={isLoadingAppointments ? "..." : appointmentEvents.filter((apt) =>
            moment(apt.start).isSame(moment(), "day")
          ).length}
          description={t('APPOINTMENTS.TODAY_SCHEDULED')}
          icon={Clock}
          variant="success"
          loading={isLoadingAppointments}
          trend={!isLoadingAppointments ? {
            value: `${appointmentEvents.filter(
              (apt) =>
                moment(apt.start).isSame(moment(), "day") &&
                apt.status === "confirmed"
            ).length} confirmed`,
            isPositive: true,
          } : undefined}
        />
        <ModernStatsCard
          title={t('APPOINTMENTS.ACTIVE_STAFF')}
          value={isLoadingStaff ? "..." : staffMembers.length}
          description={t('APPOINTMENTS.AVAILABLE_STAFF')}
          icon={Users}
          variant="info"
          loading={isLoadingStaff}
        />
        <ModernStatsCard
          title={t('APPOINTMENTS.COMPLETION_RATE')}
          value={isLoadingAppointments ? "..." : `${
            appointmentEvents.length > 0
              ? Math.round(
                  (appointmentEvents.filter((apt) => apt.status === "completed")
                    .length /
                    appointmentEvents.length) *
                    100
                )
              : 0
          }%`}
          description={t('APPOINTMENTS.SUCCESSFULLY_COMPLETED')}
          icon={Activity}
          variant="warning"
          loading={isLoadingAppointments}
          trend={!isLoadingAppointments ? {
            value: `${appointmentEvents.filter((apt) => apt.status === "completed").length} completed`,
            isPositive: true,
          } : undefined}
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
