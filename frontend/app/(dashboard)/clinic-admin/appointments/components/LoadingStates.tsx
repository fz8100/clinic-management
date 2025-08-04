import React from "react";

export const AppointmentPageSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 p-6">
      {/* Header skeleton */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <div className="h-8 bg-gray-200 rounded-lg w-64 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded-lg w-96 mt-2 animate-pulse"></div>
        </div>
        <div className="h-10 bg-gray-200 rounded-lg w-32 animate-pulse"></div>
      </div>

      {/* Stats cards skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-white p-6 rounded-xl border border-gray-200 animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-16"></div>
              </div>
              <div className="h-12 w-12 bg-gray-200 rounded-lg"></div>
            </div>
          </div>
        ))}
      </div>

      {/* Calendar skeleton */}
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <div className="h-10 bg-gray-200 rounded-lg w-16 animate-pulse"></div>
            <div className="flex items-center space-x-1">
              <div className="h-10 bg-gray-200 rounded-lg w-10 animate-pulse"></div>
              <div className="h-10 bg-gray-200 rounded-lg w-10 animate-pulse"></div>
            </div>
          </div>
          <div className="h-8 bg-gray-200 rounded-lg w-48 animate-pulse"></div>
          <div className="flex items-center bg-gray-100 rounded-lg p-1">
            <div className="h-8 bg-gray-200 rounded-md w-16 animate-pulse mr-1"></div>
            <div className="h-8 bg-gray-200 rounded-md w-16 animate-pulse mr-1"></div>
            <div className="h-8 bg-gray-200 rounded-md w-16 animate-pulse"></div>
          </div>
        </div>
        <div className="h-96 bg-gray-100 rounded-lg animate-pulse flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-lg font-medium text-gray-600">
              Loading calendar data...
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Preparing appointments and availability information
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CalendarLoadingSpinner: React.FC = () => {
  return (
    <div className="flex items-center justify-center h-96">
      <div className="text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-200 border-t-blue-600"></div>
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Loading Calendar
        </h3>
        <p className="text-sm text-gray-600">
          Please wait while we fetch your appointment data...
        </p>
      </div>
    </div>
  );
};