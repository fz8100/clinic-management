import React from "react";
import moment from "moment";
import { Users } from "lucide-react";
import { CalendarToolbarProps } from "../../types";

export const CalendarToolbar: React.FC<CalendarToolbarProps> = ({
  currentView,
  currentDate,
  appointmentEvents,
  selectedStaff,
  staffMembers,
  onViewChange,
  onDateChange,
  onStaffChange,
}) => {
  const handleNavigation = (direction: "prev" | "next" | "today") => {
    let newDate;
    switch (direction) {
      case "prev":
        newDate = moment(currentDate)
          .subtract(
            1,
            currentView === "day"
              ? "day"
              : currentView === "week"
              ? "week"
              : "month"
          )
          .toDate();
        break;
      case "next":
        newDate = moment(currentDate)
          .add(
            1,
            currentView === "day"
              ? "day"
              : currentView === "week"
              ? "week"
              : "month"
          )
          .toDate();
        break;
      case "today":
        newDate = new Date();
        break;
      default:
        return;
    }
    onDateChange(newDate);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center space-x-3">
          <button
            className="px-4 py-2 bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl text-blue-700 hover:from-blue-100 hover:to-blue-200 transition-all duration-200 font-medium shadow-sm"
            onClick={() => handleNavigation("today")}
          >
            Today
          </button>
          <div className="flex items-center space-x-1">
            <button
              className="px-3 py-2 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow-md"
              onClick={() => handleNavigation("prev")}
            >
              ←
            </button>
            <button
              className="px-3 py-2 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow-md"
              onClick={() => handleNavigation("next")}
            >
              →
            </button>
          </div>
        </div>
        
        <div className="text-center flex-1">
          <h3 className="text-lg md:text-xl font-bold text-gray-800">
            {currentView === "day"
              ? moment(currentDate).format("dddd, MMMM D, YYYY")
              : currentView === "week"
              ? `${moment(currentDate)
                  .startOf("week")
                  .format("MMM D")} - ${moment(currentDate)
                  .endOf("week")
                  .format("MMM D, YYYY")}`
              : moment(currentDate).format("MMMM YYYY")}
          </h3>
          <div className="text-sm text-gray-500 mt-1">
            {currentView === "month" &&
              `${appointmentEvents.length} appointments this month`}
            {currentView === "week" &&
              `${
                appointmentEvents.filter((apt) =>
                  moment(apt.start).isSame(currentDate, "week")
                ).length
              } appointments this week`}
            {currentView === "day" &&
              `${
                appointmentEvents.filter((apt) =>
                  moment(apt.start).isSame(currentDate, "day")
                ).length
              } appointments today`}
          </div>
        </div>
        
        <div className="flex items-center bg-gray-50 rounded-xl p-1 border border-gray-200 shadow-sm">
          <button
            className={`px-3 md:px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
              currentView === "month"
                ? "bg-white text-blue-600 shadow-sm border border-blue-200"
                : "text-gray-600 hover:text-gray-800 hover:bg-gray-100"
            }`}
            onClick={() => onViewChange("month")}
          >
            Month
          </button>
          <button
            className={`px-3 md:px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
              currentView === "week"
                ? "bg-white text-blue-600 shadow-sm border border-blue-200"
                : "text-gray-600 hover:text-gray-800 hover:bg-gray-100"
            }`}
            onClick={() => onViewChange("week")}
          >
            Week
          </button>
          <button
            className={`px-3 md:px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
              currentView === "day"
                ? "bg-white text-emerald-600 shadow-sm border border-emerald-200"
                : "text-gray-600 hover:text-gray-800 hover:bg-gray-100"
            }`}
            onClick={() => onViewChange("day")}
          >
            Day
          </button>
        </div>
      </div>
      
      {/* Staff Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex items-center bg-white border border-gray-200 rounded-lg px-4 py-2 shadow-sm">
          <Users className="h-4 w-4 text-gray-600 mr-2" />
          <select
            className="bg-white border-none text-gray-800 font-medium focus:outline-none text-sm"
            value={selectedStaff}
            onChange={(e) => onStaffChange(e.target.value)}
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
    </div>
  );
};