"use client";

import React, { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import moment from "moment";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  Calendar,
  Activity,
  Users
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ModernPageHeader, ModernSectionCard, ModernStatsCard } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme, getStatusColor } from '@/lib/designSystem';
import AppointmentDetail from "../appoinment-detail/page";
import { Appointment } from "../types";

export default function DailyAppointmentsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const clinicId = useAppSelector(selectUserClinic);

  // Get date from URL params or default to today
  const dateParam = searchParams.get("date");
  const [selectedDate, setSelectedDate] = useState(
    dateParam ? moment(dateParam) : moment()
  );

  const [selectedAppointment, setSelectedAppointment] = useState<
    Appointment | undefined
  >(undefined);
  const [viewSidebarOpen, setViewSidebarOpen] = useState(false);

  // Calculate date range for the selected day
  const dateRange = useMemo(() => {
    const start = moment(selectedDate).startOf("day");
    const end = moment(selectedDate).endOf("day");

    return {
      startDate: start.format("YYYY-MM-DD"),
      endDate: end.format("YYYY-MM-DD"),
    };
  }, [selectedDate]);

  // Fetch appointments for the selected day
  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery(
      clinicId
        ? {
            clinicId,
            startDate: dateRange.startDate,
            endDate: dateRange.endDate,
          }
        : undefined,
      { skip: !clinicId }
    );

  // Fetch staff data
  const { data: staffData, isLoading: isLoadingStaff } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    { skip: !clinicId }
  );

  // Filter staff members only
  const staffMembers = useMemo(() => {
    return staffData?.users?.filter((user) => user.role === "staff") || [];
  }, [staffData]);

  // Sort appointments by time
  const sortedAppointments = useMemo(() => {
    if (!appointmentsData?.appointments) return [];

    return [...appointmentsData.appointments].sort((a, b) => {
      return (
        new Date(a.appointmentDate).getTime() -
        new Date(b.appointmentDate).getTime()
      );
    });
  }, [appointmentsData]);

  const handleDateNavigation = (direction: "prev" | "next" | "today") => {
    let newDate;
    switch (direction) {
      case "prev":
        newDate = moment(selectedDate).subtract(1, "day");
        break;
      case "next":
        newDate = moment(selectedDate).add(1, "day");
        break;
      case "today":
        newDate = moment();
        break;
      default:
        newDate = moment(selectedDate);
    }

    setSelectedDate(newDate);
    // Update URL without page reload
    const newUrl = `/clinic-admin/appointments/daily?date=${newDate.format(
      "YYYY-MM-DD"
    )}`;
    window.history.replaceState({}, "", newUrl);
  };

  const handleAppointmentClick = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setViewSidebarOpen(true);
  };

  // Removed local getStatusColor function - now using the one from designSystem

  const formatTime = (dateString: string) => {
    return moment(dateString).format("h:mm A");
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0
      ? `${hours}h ${remainingMinutes}m`
      : `${hours}h`;
  };

  if (isLoadingAppointments || isLoadingStaff) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-200 border-t-blue-600"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Loading Daily Appointments
          </h3>
          <p className="text-sm text-gray-600">
            Please wait while we fetch your appointment data...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title="Daily Appointments"
        description={`View and manage all appointments for ${selectedDate.format("MMMM D, YYYY")}`}
        icon={CalendarDays}
        variant="primary"
        breadcrumb={[
          { label: "Appointments", href: "/clinic-admin/appointments" },
          { label: "Daily View" }
        ]}
        actions={
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="flex items-center gap-2 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Calendar
          </Button>
        }
        stats={[
          { 
            label: "Total Appointments", 
            value: sortedAppointments.length,
            trend: sortedAppointments.length > 0 ? "up" : "neutral",
            icon: Calendar
          },
          { 
            label: "Available Staff", 
            value: staffMembers.length,
            icon: Users
          }
        ]}
      />

      {/* Modern Date Navigation */}
      <ModernSectionCard 
        title="Date Navigation"
        description="Navigate between dates to view daily appointments"
        icon={Calendar}
        className="mb-6"
      >
        <div className="p-6">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center space-x-3">
              <Button
                className="h-10 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                onClick={() => handleDateNavigation("today")}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleDateNavigation("prev")}
                className="h-10 w-10 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleDateNavigation("next")}
                className="h-10 w-10 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold text-gray-900">
                {selectedDate.format("dddd, MMMM D, YYYY")}
              </h3>
              <div className="flex items-center justify-center text-sm text-gray-600 mt-1">
                <CalendarDays className="h-4 w-4 mr-2" />
                {sortedAppointments.length} appointment{sortedAppointments.length !== 1 ? "s" : ""} scheduled
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-10 w-32 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg flex items-center justify-center text-white font-semibold text-sm">
                <Activity className="h-4 w-4 mr-2" />
                {sortedAppointments.filter(apt => apt.status === 'completed').length} Completed
              </div>
            </div>
          </div>
        </div>
      </ModernSectionCard>

      {/* Modern Appointments List */}
      <ModernSectionCard 
        title="Daily Schedule"
        description={`All appointments for ${selectedDate.format("MMMM D, YYYY")}`}
        icon={Clock}
      >
        <div className="p-6">
          {sortedAppointments.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                <CalendarDays className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                No appointments scheduled
              </h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                There are no appointments scheduled for {selectedDate.format("MMMM D, YYYY")}. 
                This is a great opportunity to catch up on administrative tasks or take a well-deserved break.
              </p>
              <Button
                onClick={() => router.push('/clinic-admin/appointments/new')}
                className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
              >
                Schedule New Appointment
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedAppointments.map((appointment) => {
                const staff = staffMembers.find(
                  (s) => s.userId === appointment.staffId
                );
                const staffName = staff
                  ? `${staff.firstName} ${staff.lastName}`
                  : "Unknown Staff";
                const statusColorScheme = getColorScheme(getStatusColor(appointment.status) as any);

                return (
                  <div
                    key={appointment.appointmentId}
                    className="bg-white border border-gray-200 rounded-xl hover:shadow-lg transition-all duration-300 cursor-pointer hover:-translate-y-1 group"
                    onClick={() => handleAppointmentClick(appointment)}
                  >
                    <div className="grid grid-cols-[auto,1fr,auto] items-center gap-6 p-6">
                      {/* Time Section */}
                      <div className="text-center pr-6 border-r border-gray-200">
                        <div className="bg-blue-50 rounded-lg p-3 mb-2">
                          <Clock className="h-6 w-6 text-blue-600 mx-auto mb-1" />
                          <p className="text-lg font-bold text-blue-900">
                            {formatTime(appointment.appointmentDate)}
                          </p>
                        </div>
                        <p className="text-sm font-medium text-gray-600">
                          {formatDuration(appointment.duration)}
                        </p>
                      </div>

                      {/* Appointment Details */}
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                          {staff ? (staff.firstName[0] + staff.lastName[0]) : 'UK'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-gray-900 text-lg mb-1 truncate">
                            {appointment.type.charAt(0).toUpperCase() + appointment.type.slice(1)}
                          </h3>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-400" />
                              <span className="font-medium truncate">Dr. {staffName}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Activity className="h-4 w-4 text-gray-400" />
                              <span className="font-medium">Patient ID: {appointment.patientId}</span>
                            </div>
                          </div>
                          {appointment.notes && (
                            <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                              {appointment.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Status & Action */}
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${statusColorScheme.bg} ${statusColorScheme.text} ${statusColorScheme.border}`}>
                            {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                          </span>
                        </div>
                        <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ModernSectionCard>

      {/* Appointment Detail Sidebar */}
      <AppointmentDetail
        viewSidebarOpen={viewSidebarOpen}
        setViewSidebarOpen={setViewSidebarOpen}
        appointment={selectedAppointment}
      />
    </div>
  );
}
