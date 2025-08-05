"use client";

import React, { Suspense } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import OptimizedImageDisplay from "@/components/OptimizedImageDisplay";
import {
  ModernPageHeader,
  ModernSectionCard,
  ModernStatsCard,
  ModernEmptyState,
  ModernLoadingState,
} from "@/components/ui/modern/ModernComponents";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calendar,
  Search,
  Clock,
  User,
  ChevronLeft,
  ChevronRight,
  Filter,
  CalendarDays,
  CheckCircle,
  XCircle,
  AlertCircle,
  Stethoscope,
} from "lucide-react";
import { useStaffAppointments, type AppointmentFilterType } from "../hooks";
import type { AppointmentWithPatient } from "../types";

// Lazy-loaded components
const AppointmentFilters = React.lazy(() => import("./components/AppointmentFilters"));
const AppointmentDetails = React.lazy(() => import("./components/AppointmentDetails"));

// Mobile-first appointment item component
const AppointmentItem: React.FC<{
  appointment: AppointmentWithPatient;
  onViewDetails?: (appointment: AppointmentWithPatient) => void;
  getStatusColor: (status: string) => string;
}> = ({ appointment, onViewDetails, getStatusColor }) => {
  const isToday = new Date(appointment.appointmentDate).toDateString() === new Date().toDateString();
  const isPast = new Date(appointment.appointmentDate) < new Date();

  return (
    <div
      className={`group relative p-4 bg-gradient-to-br from-white to-gray-50/50 rounded-xl border transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 ${
        isToday ? 'border-blue-300 bg-blue-50/30' : 'border-gray-200'
      } ${onViewDetails ? 'cursor-pointer' : ''}`}
      onClick={() => onViewDetails?.(appointment)}
    >
      <div className="flex items-center justify-between">
        {/* Appointment Info */}
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          {/* Time Badge */}
          <div className={`flex flex-col items-center px-3 py-2 rounded-xl text-white shadow-lg ${
            isToday ? 'bg-gradient-to-br from-blue-500 to-blue-600' :
            isPast ? 'bg-gradient-to-br from-gray-400 to-gray-500' :
            'bg-gradient-to-br from-green-500 to-green-600'
          }`}>
            <Clock className="h-4 w-4 mb-1" />
            <span className="text-xs font-bold">
              {new Date(appointment.appointmentDate).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            {/* Date and Patient */}
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold text-gray-900">
                {new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
              {isToday && (
                <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs">
                  Today
                </Badge>
              )}
            </div>

            {/* Patient Info */}
            <div className="flex items-center space-x-2 mb-2">
              <OptimizedImageDisplay
                src=""
                alt={appointment.patientName || 'Patient'}
                fallback={
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                    <User className="h-4 w-4 text-white" />
                  </div>
                }
                className="w-8 h-8 rounded-full"
                suppressErrors={true}
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">
                  {appointment.patientName || `Patient ${appointment.patientId.slice(-8)}`}
                </p>
                <p className="text-sm text-gray-600 capitalize">
                  {appointment.type} • {appointment.duration} min
                </p>
              </div>
            </div>

            {/* Notes Preview */}
            {appointment.notes && (
              <p className="text-xs text-gray-500 truncate mt-1">
                {appointment.notes}
              </p>
            )}
          </div>
        </div>

        {/* Status and Actions */}
        <div className="flex flex-col items-end space-y-2">
          <Badge className={`${getStatusColor(appointment.status)} text-xs`}>
            {appointment.status.replace('-', ' ')}
          </Badge>
          
          {onViewDetails && (
            <Button
              size="sm"
              variant="ghost"
              className="opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0"
            >
              <ChevronRight className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

// Main component
export default function StaffAppointmentsPage() {
  const {
    appointments,
    stats,
    filters,
    currentPage,
    totalPages,
    totalItems,
    isLoading,
    error,
    updateFilters,
    resetFilters,
    goToPage,
    nextPage,
    prevPage,
    getStatusColor,
  } = useStaffAppointments();

  if (error) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <ModernPageHeader
          title="My Appointments"
          description="Unable to load appointment data"
          icon={Calendar}
          variant="danger"
        />
        <ModernEmptyState
          title="Error Loading Appointments"
          description="There was an error loading your appointment data. Please try again."
          icon={Calendar}
          action={{
            label: "Retry",
            onClick: () => window.location.reload(),
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Modern Header */}
      <ModernPageHeader
        title="My Appointments"
        description="View and manage all your appointments and schedule"
        icon={Stethoscope}
        variant="primary"
        stats={[
          { label: "Total", value: stats.total },
          { label: "Completion Rate", value: `${stats.completionRate}%` },
        ]}
      />

      {/* Modern Stats Cards - Mobile Responsive Grid */}
      <div className="grid gap-4 sm:gap-6 grid-cols-2 lg:grid-cols-4">
        <ModernStatsCard
          title="Total Appointments"
          value={stats.total}
          description="All time appointments"
          icon={Calendar}
          variant="primary"
        />
        
        <ModernStatsCard
          title="Completed"
          value={stats.completed}
          description="Successfully finished"
          icon={CheckCircle}
          variant="success"
          trend={{ value: `${stats.completionRate}%`, isPositive: stats.completionRate > 80 }}
        />
        
        <ModernStatsCard
          title="Upcoming"
          value={stats.upcoming}
          description="Scheduled ahead"
          icon={Clock}
          variant="info"
        />
        
        <ModernStatsCard
          title="Cancelled"
          value={stats.cancelled}
          description="Cancelled appointments"
          icon={XCircle}
          variant="warning"
        />
      </div>

      {/* Search and Filters - Mobile Responsive */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md w-full">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by patient name, type, or status..."
            value={filters.searchTerm || ""}
            onChange={(e) => updateFilters({ searchTerm: e.target.value })}
            className="pl-10"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select
            value={filters.type}
            onValueChange={(value: AppointmentFilterType) => updateFilters({ type: value })}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Appointments</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="past">Past</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          
          <Suspense fallback={<div className="w-8 h-8 bg-gray-200 rounded animate-pulse" />}>
            <AppointmentFilters
              filters={filters}
              onFiltersChange={updateFilters}
              onReset={resetFilters}
            />
          </Suspense>
          
          <div className="text-sm text-muted-foreground hidden sm:block">
            {totalItems} appointments
          </div>
        </div>
      </div>

      {/* Appointments List - Modern Card Layout */}
      <ModernSectionCard
        title="Appointments"
        description={`${totalItems} appointments ${filters.type !== 'all' ? `(${filters.type})` : ''}`}
        icon={Calendar}
        variant="secondary"
        className="min-h-96"
      >
        {isLoading ? (
          <ModernLoadingState 
            title="Loading appointments..." 
            description="Please wait while we fetch your appointment data"
          />
        ) : appointments.length === 0 ? (
          <ModernEmptyState
            title={filters.searchTerm ? "No appointments found" : "No appointments"}
            description={
              filters.searchTerm
                ? "Try adjusting your search criteria or filters"
                : filters.type === "upcoming"
                ? "You have no upcoming appointments"
                : filters.type === "past"
                ? "You have no past appointments"
                : "You have no appointments scheduled"
            }
            icon={Calendar}
            action={
              filters.searchTerm || filters.type !== 'all'
                ? {
                    label: "Clear Filters",
                    onClick: resetFilters,
                  }
                : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            {/* Appointments Grid */}
            <div className="space-y-4">
              {appointments.map((appointment) => (
                <Suspense 
                  key={appointment.appointmentId}
                  fallback={
                    <div className="h-24 bg-gray-100 rounded-xl animate-pulse" />
                  }
                >
                  <AppointmentItem
                    appointment={appointment}
                    getStatusColor={getStatusColor}
                  />
                </Suspense>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row gap-4 items-center justify-between pt-6 border-t">
                <div className="text-sm text-muted-foreground">
                  Showing {(currentPage - 1) * 10 + 1} to{" "}
                  {Math.min(currentPage * 10, totalItems)} of {totalItems} appointments
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={prevPage}
                    disabled={currentPage === 1}
                    className="hidden sm:flex"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={prevPage}
                    disabled={currentPage === 1}
                    className="sm:hidden"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  
                  {/* Page Numbers - Mobile: Show current page, Desktop: Show range */}
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
                      const pageNum = Math.max(1, Math.min(totalPages, currentPage - 1 + i));
                      if (pageNum > totalPages) return null;
                      
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => goToPage(pageNum)}
                          className="w-10"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={nextPage}
                    disabled={currentPage === totalPages}
                    className="hidden sm:flex"
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={nextPage}
                    disabled={currentPage === totalPages}
                    className="sm:hidden"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </ModernSectionCard>
    </div>
  );
}
