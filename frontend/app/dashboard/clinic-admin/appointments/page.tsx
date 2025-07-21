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
import {
  Calendar as CalendarIcon,
  Plus,
  Clock,
  Users,
  UserCheck,
} from "lucide-react";

import "react-big-calendar/lib/css/react-big-calendar.css";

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
  type: 'availability';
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
    const start = moment(currentDate).startOf(currentView === 'day' ? 'day' : 'month');
    const end = moment(currentDate).endOf(currentView === 'day' ? 'day' : 'month');
    
    if (currentView === 'week') {
      start.startOf('week');
      end.endOf('week');
    }
    
    return {
      startDate: start.format('YYYY-MM-DD'),
      endDate: end.format('YYYY-MM-DD')
    };
  }, [currentDate, currentView]);

  // Redirect if not clinic admin
  if (userRole !== "clinic_admin") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don't have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  // Fetch data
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
    return staffData?.users?.filter(user => user.role === 'staff') || [];
  }, [staffData]);

  // Process appointments into calendar events
  const appointmentEvents: AppointmentEvent[] = useMemo(() => {
    if (!appointmentsData?.appointments) return [];

    return appointmentsData.appointments.map((appointment) => {
      const startDate = new Date(appointment.appointmentDate);
      const endDate = new Date(startDate.getTime() + appointment.duration * 60000);
      
      const staff = staffMembers.find(s => s.userId === appointment.staffId);
      const staffName = staff ? `${staff.firstName} ${staff.lastName}` : 'Unknown Staff';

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
    if (!availabilityData?.availability || currentView !== 'day') return [];

    const events: AvailabilityEvent[] = [];
    
    availabilityData.availability.forEach((availability) => {
      const staff = staffMembers.find(s => s.userId === availability.staffId);
      const staffName = staff ? `${staff.firstName} ${staff.lastName}` : 'Unknown Staff';
      
      availability.timeSlots.forEach((slot, index) => {
        const startDate = new Date(`${availability.date}T${slot.startTime}:00`);
        const endDate = new Date(`${availability.date}T${slot.endTime}:00`);
        
        events.push({
          id: `${availability.availabilityId}-${index}`,
          type: 'availability',
          title: `${staffName} - ${slot.isAvailable ? 'Available' : 'Busy'}`,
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
  const eventStyleGetter = useCallback((event: AppointmentEvent | AvailabilityEvent) => {
    let backgroundColor = '#3174ad';
    let borderColor = '#3174ad';
    
    if ('type' in event && event.type === 'availability') {
      const availEvent = event as AvailabilityEvent;
      backgroundColor = availEvent.isAvailable ? '#22c55e' : '#ef4444';
      borderColor = backgroundColor;
      return {
        style: {
          backgroundColor,
          borderColor,
          opacity: 0.7,
          color: 'white',
          border: 'none',
          fontSize: '12px'
        }
      };
    } else {
      const appointmentEvent = event as AppointmentEvent;
      switch (appointmentEvent.status) {
        case 'scheduled':
          backgroundColor = '#f59e0b';
          break;
        case 'confirmed':
          backgroundColor = '#06b6d4';
          break;
        case 'in-progress':
          backgroundColor = '#8b5cf6';
          break;
        case 'completed':
          backgroundColor = '#22c55e';
          break;
        case 'cancelled':
          backgroundColor = '#ef4444';
          break;
        case 'no-show':
          backgroundColor = '#6b7280';
          break;
      }
    }

    return {
      style: {
        backgroundColor,
        borderColor,
        color: 'white',
        border: 'none'
      }
    };
  }, []);

  const handleSelectEvent = (event: AppointmentEvent | AvailabilityEvent) => {
    if ('appointmentId' in event) {
      // Handle appointment click
      console.log('Selected appointment:', event);
      // You could open a modal or navigate to appointment details
    }
  };

  const handleSelectSlot = (slotInfo: { start: Date; end: Date }) => {
    // Navigate to create appointment page with the selected time
    const searchParams = new URLSearchParams({
      date: moment(slotInfo.start).format('YYYY-MM-DD'),
      time: moment(slotInfo.start).format('HH:mm'),
      duration: moment(slotInfo.end).diff(moment(slotInfo.start), 'minutes').toString(),
      ...(selectedStaff !== "all" && { staffId: selectedStaff }),
    });
    
    router.push(`/dashboard/clinic-admin/appointments/new?${searchParams.toString()}`);
  };

  if (isLoadingStaff || isLoadingAppointments || isLoadingAvailability) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">Loading appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Appointments Calendar</h1>
          <p className="text-muted-foreground">
            Manage clinic appointments and staff availability
          </p>
        </div>
        <Button onClick={() => router.push("/dashboard/clinic-admin/appointments/new")}>
          <Plus className="mr-2 h-4 w-4" />
          New Appointment
        </Button>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Users className="h-4 w-4" />
            <Select value={selectedStaff} onValueChange={setSelectedStaff}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select staff" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Staff</SelectItem>
                {staffMembers.map((staff) => (
                  <SelectItem key={staff.userId} value={staff.userId}>
                    {staff.firstName} {staff.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded"></div>
            <span>Scheduled</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-cyan-500 rounded"></div>
            <span>Confirmed</span>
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

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointmentEvents.length}</div>
            <p className="text-xs text-muted-foreground">
              For selected period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Appointments</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {appointmentEvents.filter(apt => 
                moment(apt.start).isSame(moment(), 'day')
              ).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Scheduled for today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Staff</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{staffMembers.length}</div>
            <p className="text-xs text-muted-foreground">
              Available for appointments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Confirmed Today</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {appointmentEvents.filter(apt => 
                moment(apt.start).isSame(moment(), 'day') && apt.status === 'confirmed'
              ).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Ready to proceed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Calendar */}
      <Card>
        <CardContent className="p-6">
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
              views={['month', 'week', 'day']}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}