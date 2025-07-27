import React from "react";
import moment from "moment";
import { AppointmentEvent, AvailabilityEvent } from "../../types";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CustomMonthViewProps {
  currentDate: Date;
  onNavigate: (date: Date) => void;
  appointmentEvents: AppointmentEvent[];
  availabilityEvents: AvailabilityEvent[];
  onSelectSlot: (slotInfo: { start: Date; end: Date }) => void;
  onSelectEvent: (
    event: AppointmentEvent | { appointments: AppointmentEvent[] }
  ) => void;
}

export default function CustomMonthView({
  currentDate,
  onNavigate,
  appointmentEvents,
  availabilityEvents,
  onSelectSlot,
  onSelectEvent,
}: CustomMonthViewProps) {
  // Generate calendar grid
  const startOfMonth = moment(currentDate).startOf("month");
  const endOfMonth = moment(currentDate).endOf("month");
  const startOfCalendar = moment(startOfMonth).startOf("week");
  const endOfCalendar = moment(endOfMonth).endOf("week");

  const calendarDays = [];
  let current = moment(startOfCalendar);

  while (current.isSameOrBefore(endOfCalendar)) {
    calendarDays.push(moment(current));
    current.add(1, "day");
  }

  // Group appointments by date
  const appointmentsByDate = appointmentEvents.reduce((acc, appointment) => {
    const dateKey = moment(appointment.start).format("YYYY-MM-DD");
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(appointment);
    return acc;
  }, {} as Record<string, AppointmentEvent[]>);

  // Group availability by date
  const availabilityByDate = availabilityEvents.reduce((acc, availability) => {
    const dateKey = moment(availability.start).format("YYYY-MM-DD");
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(availability);
    return acc;
  }, {} as Record<string, AvailabilityEvent[]>);

  const handlePrevMonth = () => {
    const prevMonth = moment(currentDate).subtract(1, "month").toDate();
    onNavigate(prevMonth);
  };

  const handleNextMonth = () => {
    const nextMonth = moment(currentDate).add(1, "month").toDate();
    onNavigate(nextMonth);
  };

  const handleDayClick = (day: moment.Moment) => {
    const dayStart = day.startOf("day").toDate();
    const dayEnd = moment(day).endOf("day").toDate();
    onSelectSlot({ start: dayStart, end: dayEnd });
  };

  const handleAppointmentClick = (appointments: AppointmentEvent[]) => {
    if (appointments.length === 1) {
      onSelectEvent(appointments[0]);
    } else {
      onSelectEvent({ appointments });
    }
  };

  const getClass = (event: AppointmentEvent) => {
    switch (event.status) {
      case "scheduled":
        return `bg-yellow-100 border-yellow-300 text-yellow-800`;
      case "confirmed":
        return `bg-blue-100 border-blue-300 text-blue-800`;
      case "in-progress":
        return `bg-blue-100 border-purple-300 text-purple-800`;
      case "completed":
        return `bg-green-100 border-green-300 text-green-500`;
      case "cancelled":
        return `bg-red-100 border-red-300 text-red-500`;
      case "no-show":
        return `bg-gray-100 border-gray-300 text-gray-500`;
    }
    return "bg-gray-100 border-gray-300 text-gray-500";
  };

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrevMonth}
          className="flex items-center gap-1"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>
        <h2 className="text-xl font-semibold">
          {moment(currentDate).format("MMMM YYYY")}
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={handleNextMonth}
          className="flex items-center gap-1"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Days of week header */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div
            key={day}
            className="p-2 text-center text-sm font-medium text-gray-500 bg-gray-50 rounded"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1 p-1">
        {calendarDays.map((day) => {
          const dateKey = day.format("YYYY-MM-DD");
          const dayAppointments = appointmentsByDate[dateKey] || [];
          const dayAvailability = availabilityByDate[dateKey] || [];
          const isCurrentMonth = day.isSame(currentDate, "month");
          const isToday = day.isSame(moment(), "day");

          return (
            <div
              key={dateKey}
              className={`
                min-h-[120px] p-1 border rounded-lg cursor-pointer transition-colors
                ${isCurrentMonth ? "bg-white" : "bg-gray-50"}
                ${isToday ? "ring-1 ring-blue-500" : ""}
                hover:bg-gray-50
              `}
              onClick={() => handleDayClick(day)}
            >
              {/* Day number */}
              <div className="flex justify-between items-start mb-2">
                <span
                  className={`
                    text-sm font-medium
                    ${isCurrentMonth ? "text-gray-900" : "text-gray-400"}
                    ${isToday ? "text-blue-600" : ""}
                  `}
                >
                  {day.format("D")}
                </span>
              </div>

              {/* Availability display */}
              {dayAvailability.length > 0 && (
                <div className="mb-2">
                  <div className="text-xs text-gray-500 mb-1"></div>
                  <div className="space-y-1">
                    {dayAvailability?.length && (
                      <div className="text-xs px-2 py-1 rounded font-mono bg-green-100 text-green-800">
                        <span>Availability ✓</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Appointments display */}

              {dayAppointments.length > 0 && (
                <div className="space-y-1">
                  {/* First appointment */}
                  <div
                    className={`${getClass(
                      dayAppointments[0]
                    )} text-xs px-2 py-1 rounded cursor-pointer`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAppointmentClick([dayAppointments[0]]);
                    }}
                  >
                    {moment(dayAppointments[0].start).format("HH:mm")} -{" "}
                    {dayAppointments[0].type}
                  </div>

                  {/* Show more button if there are additional appointments */}
                  {dayAppointments.length > 1 && (
                    <button
                      className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 w-full text-left"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAppointmentClick(dayAppointments);
                      }}
                    >
                      +{dayAppointments.length - 1} more
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
