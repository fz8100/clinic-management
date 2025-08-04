import React, { useMemo } from "react";
import { Components, Event } from "react-big-calendar";
import moment from "moment";
import { useRouter } from "next/navigation";
import { AppointmentEvent, AvailabilityEvent, CalendarEvent } from "../../types";

interface CustomShowMoreProps {
  count: number;
  date: Date;
  onShowMore: () => void;
}

const CustomShowMore: React.FC<CustomShowMoreProps> = ({
  count,
  date,
  onShowMore,
}) => {
  const router = useRouter();
  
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

export const useCustomCalendarComponents = (staffMembers: any[]) => {
  return useMemo(
    (): Components<CalendarEvent, object> => ({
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
        event: ({ event }: { event: CalendarEvent }) => {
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
        event: ({ event }: { event: CalendarEvent }) => {
          const appointmentEvent = event as AppointmentEvent;
          const staff = staffMembers.find((s) => s.userId === appointmentEvent.patientName);
          const staffInitials = staff ? `${staff.firstName[0]}${staff.lastName[0]}` : appointmentEvent.staffName.split(' ').map(n => n[0]).join('');
          
          return (
            <div className="weekly-appointment-block h-full w-full">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold truncate">
                    {moment(appointmentEvent.start).format("h:mm A")}
                  </div>
                  <div className="text-xs opacity-90 truncate">
                    {appointmentEvent.type.charAt(0).toUpperCase() + appointmentEvent.type.slice(1)}
                  </div>
                </div>
                <div className="flex-shrink-0 ml-2">
                  <div className="w-6 h-6 rounded-full bg-white bg-opacity-20 flex items-center justify-center text-xs font-bold">
                    {staffInitials}
                  </div>
                </div>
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
        event: ({ event }: { event: CalendarEvent }) => {
          // Handle availability events differently
          if ("type" in event && (event as any).type === "availability") {
            const availabilityEvent = event as AvailabilityEvent;
            return (
              <div className="h-full w-full flex items-center justify-center px-2">
                <span className="text-xs font-medium opacity-80 text-center truncate">
                  {availabilityEvent.staffName} - Available
                </span>
              </div>
            );
          }

          // Handle appointments
          const appointmentEvent = event as AppointmentEvent;
          
          // Handle "show more" events
          if (appointmentEvent.type === "show-more") {
            return (
              <div className="h-full w-full flex items-center justify-center">
                <span className="text-xs font-semibold text-blue-700">
                  {appointmentEvent.title}
                </span>
              </div>
            );
          }

          // Regular appointment display
          return (
            <div className="h-full w-full px-2 py-1 shadow-sm hover:shadow-lg transition-all duration-200 bg-white rounded-md border-l-4 border-blue-500">
              <div className="flex flex-col h-full justify-between">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 truncate">
                    {appointmentEvent.type.charAt(0).toUpperCase() + appointmentEvent.type.slice(1)}
                  </div>
                  <div className="text-xs text-gray-600 truncate">
                    Dr. {appointmentEvent.staffName.split(" ")[0]}
                  </div>
                  <div className="text-xs text-gray-500 truncate">
                    Patient: {appointmentEvent.patientName}
                  </div>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div
                    className={`text-xs px-2 py-1 rounded-full font-medium ${
                      appointmentEvent.status === "confirmed"
                        ? "bg-green-100 text-green-700"
                        : appointmentEvent.status === "scheduled"
                        ? "bg-blue-100 text-blue-700"
                        : appointmentEvent.status === "completed"
                        ? "bg-gray-100 text-gray-700"
                        : appointmentEvent.status === "in-progress"
                        ? "bg-purple-100 text-purple-700"
                        : appointmentEvent.status === "cancelled"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {appointmentEvent.status}
                  </div>
                  <div className="text-xs text-gray-400">
                    {appointmentEvent.duration}min
                  </div>
                </div>
              </div>
            </div>
          );
        },
      },
    }),
    [staffMembers]
  );
};