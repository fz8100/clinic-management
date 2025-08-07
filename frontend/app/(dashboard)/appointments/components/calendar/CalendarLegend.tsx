import React from "react";

export const CalendarLegend: React.FC = () => {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600">
      <div className="flex items-center">
        <span className="h-2 w-2 rounded-full bg-yellow-400 mr-1.5"></span>
        Scheduled
      </div>
      <div className="flex items-center">
        <span className="h-2 w-2 rounded-full bg-blue-500 mr-1.5"></span>
        Confirmed
      </div>
      <div className="flex items-center">
        <span className="h-2 w-2 rounded-full bg-green-500 mr-1.5"></span>
        Available
      </div>
      <div className="flex items-center">
        <span className="h-2 w-2 rounded-full bg-red-500 mr-1.5"></span>
        Busy
      </div>
    </div>
  );
};