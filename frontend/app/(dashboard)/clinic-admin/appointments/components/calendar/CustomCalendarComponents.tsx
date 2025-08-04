import React, { useMemo } from "react";
import { Components } from "react-big-calendar";
import moment from "moment";
import { useRouter } from "next/navigation";
import {
  AppointmentEvent,
  AvailabilityEvent,
  CalendarEvent,
} from "../../types";

// Utility function to get staff initials
const getStaffInitials = (fullName: string): string => {
  const names = fullName.trim().split(" ");
  if (names.length >= 2) {
    return `${names[0][0]}. ${names[names.length - 1]}`;
  }
  return fullName;
};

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

          const timeRange = `${moment(appointmentEvent.start).format(
            "h:mm A"
          )} - ${moment(appointmentEvent.end).format("h:mm A")}`;
          const staffDisplay = getStaffInitials(appointmentEvent.staffName);

          return (
            <div className="h-full w-full px-2 py-1 text-xs font-medium">
              <div className="truncate">{staffDisplay}</div>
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

          const timeRange = `${moment(appointmentEvent.start).format(
            "h:mm A"
          )} - ${moment(appointmentEvent.end).format("h:mm A")}`;
          const staffDisplay = getStaffInitials(appointmentEvent.staffName);
          const typeDisplay =
            appointmentEvent.type.charAt(0).toUpperCase() +
            appointmentEvent.type.slice(1);
          const statusDisplay =
            appointmentEvent.status.charAt(0).toUpperCase() +
            appointmentEvent.status.slice(1);

          // Minimalist day view display
          return (
            <div className="h-full w-full px-2 py-1 bg-white border-l-2 border-gray-300">
              <div className="flex items-center justify-between h-full text-xs">
                <div className="flex-1 truncate">
                  <span className="font-medium">{timeRange}</span>
                  <span className="mx-1">-</span>
                  <span className="font-medium">{staffDisplay}</span>
                  <span className="mx-1">-</span>
                  <span>{typeDisplay}</span>
                </div>
                <div className="ml-2 text-right flex-shrink-0">
                  <span className="font-medium">{statusDisplay}</span>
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
