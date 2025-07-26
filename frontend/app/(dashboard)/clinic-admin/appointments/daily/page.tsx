"use client";

import React, { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import moment from "moment";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "confirmed":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "in-progress":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-200";
      case "no-show":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatTime = (dateString: string) => {
    return moment(dateString).format("HH:mm");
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
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">
            Daily Appointments
          </h2>
          <p className="text-gray-500 mt-1">
            View all appointments for {selectedDate.format("MMMM D, YYYY")}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back to Calendar
        </Button>
      </div>

      {/* Date Navigation */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <Button
            className="bg-blue-600 text-white hover:bg-blue-700"
            onClick={() => handleDateNavigation("today")}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => handleDateNavigation("prev")}
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => handleDateNavigation("next")}
          >
            <ChevronRightIcon className="h-4 w-4" />
          </Button>
        </div>
        <h3 className="text-xl font-semibold text-gray-800">
          {selectedDate.format("dddd, MMMM D, YYYY")}
        </h3>
        <div className="flex items-center text-sm text-gray-600">
          <CalendarDaysIcon className="h-4 w-4 mr-2" />
          {sortedAppointments.length} appointment
          {sortedAppointments.length !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Appointments List */}
      <div className="space-y-4">
        {sortedAppointments.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CalendarDaysIcon className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No appointments scheduled
              </h3>
              <p className="text-gray-500 text-center">
                There are no appointments scheduled for{" "}
                {selectedDate.format("MMMM D, YYYY")}.
              </p>
            </CardContent>
          </Card>
        ) : (
          sortedAppointments.map((appointment) => {
            const staff = staffMembers.find(
              (s) => s.userId === appointment.staffId
            );
            const staffName = staff
              ? `${staff.firstName} ${staff.lastName}`
              : "Unknown Staff";

            return (
              <Card
                key={appointment.appointmentId}
                className="hover:shadow-md transition-shadow cursor-pointer rounded-xl"
                onClick={() => handleAppointmentClick(appointment)}
              >
                <div className="grid grid-cols-[auto,1fr,auto] items-center gap-6 p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="text-center pr-6 border-r border-gray-200">
                    <p className="text-lg font-semibold text-gray-800">
                      {formatTime(appointment.appointmentDate)}
                    </p>
                    <p className="text-sm text-gray-500">
                      {formatDuration(appointment.duration)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="size-6"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 text-lg">
                        {appointment.type.charAt(0).toUpperCase() +
                          appointment.type.slice(1)}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        <span className="font-medium">Staff:</span> {staffName}{" "}
                        <span className="mx-2 text-gray-300">|</span>{" "}
                        <span className="font-medium">Patient ID:</span>{" "}
                        {appointment.patientId}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span
                      className={`${getStatusColor(
                        appointment.status
                      )} border px-3 py-1 text-xs font-semibold text-red-700 bg-red-100 rounded-full`}
                    >
                      {appointment.status.charAt(0).toUpperCase() +
                        appointment.status.slice(1)}
                    </span>
                    <ChevronRightIcon className="h-5 w-5 text-gray-400" />
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Appointment Detail Sidebar */}
      <AppointmentDetail
        viewSidebarOpen={viewSidebarOpen}
        setViewSidebarOpen={setViewSidebarOpen}
        appointment={selectedAppointment}
      />
    </div>
  );
}
