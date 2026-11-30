import React, { useEffect } from "react";
import { Calendar, momentLocalizer } from "react-big-calendar";
import moment from "moment";
import { CalendarIcon } from "@heroicons/react/24/outline";
import { useCustomCalendarComponents } from "./CustomCalendarComponents";
import { useEventStyleGetter } from "../../styles/eventStyles";
import { injectCalendarStyles, removeCalendarStyles } from "../../styles/calendarStyles";
import { calendarFormats } from "../../utils/calendarHelpers";
import { CalendarWrapperProps } from "../../types";
import { useGetCalendarBoundsQuery } from "@/store/api/clinicConfigurationApi";

const localizer = momentLocalizer(moment);

export const CalendarWrapper: React.FC<CalendarWrapperProps> = ({
  currentView,
  currentDate,
  allEvents,
  staffMembers,
  hasNoData,
  onSelectEvent,
  onSelectSlot,
  onShowMore,
  onViewChange,
  onNavigate,
}) => {
  const components = useCustomCalendarComponents(staffMembers);
  const eventStyleGetter = useEventStyleGetter(currentView);
  const { data: calendarBounds } = useGetCalendarBoundsQuery();
  
  // Parse operating hours for min/max times
  const getCalendarTimes = () => {
    if (calendarBounds?.calendarBounds) {
      const { minTime, maxTime } = calendarBounds.calendarBounds;
      
      // Parse time strings (HH:mm) to create Date objects
      const [minHour, minMinute] = minTime.split(':').map(Number);
      const [maxHour, maxMinute] = maxTime.split(':').map(Number);
      
      return {
        min: new Date(2024, 0, 1, minHour, minMinute),
        max: new Date(2024, 0, 1, maxHour, maxMinute)
      };
    }
    
    // Default to full day if no operating hours set
    return {
      min: new Date(2024, 0, 1, 0, 0),
      max: new Date(2024, 0, 1, 23, 59)
    };
  };
  
  const { min: calendarMin, max: calendarMax } = getCalendarTimes();

  useEffect(() => {
    injectCalendarStyles();
    return () => {
      removeCalendarStyles();
    };
  }, []);

  return (
    <div
      className={`rounded-xl overflow-hidden border relative shadow-sm ${
        currentView === "week"
          ? "border-blue-200 bg-gradient-to-b from-blue-50/30 to-white"
          : currentView === "day"
          ? "border-emerald-200 bg-gradient-to-b from-emerald-50/30 to-white"
          : "border-gray-200"
      }`}
      style={{
        minHeight:
          currentView === "day"
            ? "1200px"
            : currentView === "week"
            ? "100%"
            : "600px",
      }}
    >
      <Calendar
        localizer={localizer}
        events={allEvents}
        startAccessor="start"
        endAccessor="end"
        style={{
          height: "100%",
          minHeight:
            currentView === "day"
              ? "1200px"
              : currentView === "week"
              ? "100%"
              : "600px",
        }}
        className="custom-calendar"
        onSelectEvent={onSelectEvent}
        onSelectSlot={onSelectSlot}
        onShowMore={onShowMore}
        selectable={currentView !== "month"}
        view={currentView}
        onView={onViewChange}
        date={currentDate}
        onNavigate={onNavigate}
        formats={calendarFormats}
        step={15}
        timeslots={4}
        min={calendarMin}
        max={calendarMax}
        views={["month", "week", "day"]}
        toolbar={false}
        components={components}
        popup={false}
        showMultiDayTimes
        popupOffset={30}
        eventPropGetter={(event) => {
          return eventStyleGetter(event as any);
        }}
      />

      {/* Modern Empty state overlay */}
      {hasNoData && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/90 backdrop-blur-sm rounded-xl">
          <div className="text-center p-8">
            <div className="inline-flex p-4 rounded-full bg-blue-100 mb-6">
              <CalendarIcon className="h-16 w-16 text-blue-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              No appointments scheduled
            </h3>
            <p className="text-gray-600 mb-8 max-w-md">
              {currentView === "day"
                ? "There are no appointments or availability slots for this day."
                : currentView === "week"
                ? "There are no appointments or availability slots for this week."
                : "There are no appointments or availability slots for this month."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};