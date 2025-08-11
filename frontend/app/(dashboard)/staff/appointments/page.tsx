"use client";

import React, { Suspense } from "react";
import { useRouter } from "next/navigation";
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
  FileText,
  Eye,
  Phone,
  Mail,
  ChevronRightIcon,
} from "lucide-react";
import { useStaffAppointments, type AppointmentFilterType } from "../hooks";
import type { AppointmentWithPatient } from "../types";

// Lazy-loaded components
const AppointmentFilters = React.lazy(() => import("./components/AppointmentFilters"));
const AppointmentDetails = React.lazy(() => import("./components/AppointmentDetails"));

// Professional table-like appointment item component
const AppointmentItem: React.FC<{
  appointment: AppointmentWithPatient;
  getStatusColor: (status: string) => string;
  onViewDetails: (appointment: AppointmentWithPatient) => void;
}> = ({ appointment, getStatusColor, onViewDetails }) => {
  const router = useRouter();
  const isToday = new Date(appointment.appointmentDate).toDateString() === new Date().toDateString();
  const isPast = new Date(appointment.appointmentDate) < new Date();

  const handleViewDetails = () => {
    router.push(`/staff/appointments/${appointment.appointmentId}`);
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.stopPropagation();
    onViewDetails(appointment);
  };

  return (
    <div
      className={`group relative bg-white border rounded-xl transition-all duration-300 hover:shadow-lg hover:shadow-blue-100/50 hover:-translate-y-0.5 cursor-pointer ${
        isToday ? 'border-blue-200 bg-gradient-to-r from-blue-50/50 to-transparent' : 'border-gray-200 hover:border-blue-300'
      }`}
      onClick={handleViewDetails}
    >
      {/* Professional table-like layout */}
      <div className="p-5">
        {/* Header Row */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            {/* Time Badge */}
            <div className={`flex items-center px-3 py-1.5 rounded-lg text-white shadow-sm ${
              isToday ? 'bg-gradient-to-r from-blue-500 to-blue-600' :
              isPast ? 'bg-gradient-to-r from-gray-400 to-gray-500' :
              'bg-gradient-to-r from-emerald-500 to-emerald-600'
            }`}>
              <Clock className="h-4 w-4 mr-2" />
              <span className="text-sm font-semibold">
                {new Date(appointment.appointmentDate).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            {/* Date */}
            <div className="text-gray-700">
              <span className="font-medium">
                {new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </span>
              {isToday && (
                <Badge variant="secondary" className="ml-2 bg-blue-100 text-blue-700">
                  Today
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Badge className={`${getStatusColor(appointment.status)}`}>
              {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1).replace('-', ' ')}
            </Badge>
            <Button
              size="sm"
              variant="ghost"
              className="opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={handleQuickView}
            >
              <Eye className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Patient Information Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Patient Details */}
          <div className="flex items-center space-x-3">
            <div className="relative">
              <OptimizedImageDisplay
                imageUrl=""
                alt={appointment.patientName || 'Patient'}
                fallbackInitials={appointment.patientName ? appointment.patientName.charAt(0) : 'P'}
                size={40}
                className="w-10 h-10 rounded-full"
                suppressErrors={true}
              />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-white rounded-full border-2 border-gray-200 flex items-center justify-center">
                <div className={`w-2 h-2 rounded-full ${
                  appointment.status === 'completed' ? 'bg-green-500' :
                  appointment.status === 'confirmed' ? 'bg-blue-500' :
                  appointment.status === 'cancelled' ? 'bg-red-500' :
                  'bg-yellow-500'
                }`} />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-gray-900 truncate">
                {appointment.patientName || `Patient ${appointment.patientId.slice(-8)}`}
              </p>
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                {appointment.patientEmail && (
                  <div className="flex items-center">
                    <Mail className="h-3 w-3 mr-1" />
                    <span className="truncate max-w-[120px]">{appointment.patientEmail}</span>
                  </div>
                )}
                {appointment.patientPhone && (
                  <div className="flex items-center">
                    <Phone className="h-3 w-3 mr-1" />
                    <span>{appointment.patientPhone}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Appointment Type & Duration */}
          <div className="flex items-center space-x-2">
            <div className="px-3 py-1 bg-gray-100 rounded-lg">
              <div className="flex items-center space-x-2">
                <Stethoscope className="h-4 w-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700 capitalize">
                  {appointment.type}
                </span>
              </div>
              <div className="text-xs text-gray-500 mt-0.5">
                {appointment.duration} minutes
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-2">
            <Button
              size="sm"
              variant="outline"
              className="opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-blue-50 hover:border-blue-300"
              onClick={handleQuickView}
            >
              <Eye className="h-4 w-4 mr-1" />
              Quick View
            </Button>
            <Button
              size="sm" 
              className="opacity-0 group-hover:opacity-100 transition-all duration-300 bg-blue-600 hover:bg-blue-700"
              onClick={handleViewDetails}
            >
              <FileText className="h-4 w-4 mr-1" />
              Details
              <ChevronRightIcon className="h-3 w-3 ml-1" />
            </Button>
          </div>
        </div>

        {/* Notes Row (if exists) */}
        {appointment.notes && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex items-start space-x-2">
              <FileText className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-600 leading-relaxed">
                {appointment.notes}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Main component
export default function StaffAppointmentsPage() {
  const [selectedAppointment, setSelectedAppointment] = React.useState<AppointmentWithPatient | null>(null);
  const [isQuickViewOpen, setIsQuickViewOpen] = React.useState(false);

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

  const handleQuickView = (appointment: AppointmentWithPatient) => {
    setSelectedAppointment(appointment);
    setIsQuickViewOpen(true);
  };

  const handleCloseQuickView = () => {
    setIsQuickViewOpen(false);
    setSelectedAppointment(null);
  };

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

      {/* Appointments List - Professional Table Layout */}
      <ModernSectionCard
        title="Appointment Schedule"
        description={`${totalItems} appointments scheduled ${filters.type !== 'all' ? `• Filtered by: ${filters.type}` : ''}`}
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
                    onViewDetails={handleQuickView}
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

      {/* Quick View Modal */}
      <Suspense fallback={null}>
        <AppointmentDetails
          appointment={selectedAppointment}
          isOpen={isQuickViewOpen}
          onClose={handleCloseQuickView}
        />
      </Suspense>
    </div>
  );
}
