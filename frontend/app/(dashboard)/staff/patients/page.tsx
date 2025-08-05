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
  User,
  Search,
  Phone,
  Mail,
  Calendar,
  Clock,
  ChevronRight,
  Filter,
  Users,
  UserCheck,
  Activity,
  TrendingUp,
} from "lucide-react";
import { useStaffPatients } from "../hooks";
import type { PatientSearchResult } from "../types";

// Lazy-loaded components for better performance
const PatientCard = React.lazy(() => import("./components/PatientCard"));
const PatientFilters = React.lazy(() => import("./components/PatientFilters"));

// Mobile-first patient item component
const PatientListItem: React.FC<{
  patient: PatientSearchResult;
  onViewDetails: (patientId: string) => void;
}> = ({ patient, onViewDetails }) => (
  <div
    className="group relative p-4 bg-gradient-to-br from-white to-gray-50/50 rounded-xl border border-gray-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
    onClick={() => onViewDetails(patient.patientId)}
  >
    <div className="flex items-center justify-between">
      {/* Patient Info */}
      <div className="flex items-center space-x-3 flex-1 min-w-0">
        <div className="relative">
          <OptimizedImageDisplay
            src=""
            alt={patient.name}
            fallback={
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
                <User className="h-6 w-6 text-white" />
              </div>
            }
            className="w-12 h-12 rounded-full"
            suppressErrors={true}
          />
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-gray-900 truncate">{patient.name}</h3>
            <Badge variant="outline" className="text-xs">
              {patient.totalVisits} visits
            </Badge>
          </div>
          
          {/* Contact Info - Mobile Responsive */}
          <div className="space-y-1">
            {patient.email && (
              <div className="flex items-center text-sm text-gray-600 truncate">
                <Mail className="h-3 w-3 mr-2 flex-shrink-0" />
                <span className="truncate">{patient.email}</span>
              </div>
            )}
            {patient.phone && (
              <div className="flex items-center text-sm text-gray-600">
                <Phone className="h-3 w-3 mr-2 flex-shrink-0" />
                <span>{patient.phone}</span>
              </div>
            )}
          </div>

          {/* Appointment Info */}
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
            {patient.lastVisit && (
              <div className="flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                Last: {new Date(patient.lastVisit).toLocaleDateString()}
              </div>
            )}
            {patient.nextAppointment && (
              <div className="flex items-center text-blue-600">
                <Calendar className="h-3 w-3 mr-1" />
                Next: {new Date(patient.nextAppointment).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="flex-shrink-0 ml-4">
        <Button
          size="sm"
          variant="ghost"
          className="opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  </div>
);

// Main component
export default function StaffPatientsPage() {
  const router = useRouter();
  const {
    patients,
    stats,
    filters,
    isLoading,
    error,
    updateFilters,
    resetFilters,
  } = useStaffPatients();

  const handleViewPatientDetails = (patientId: string) => {
    router.push(`/staff/patients/${patientId}`);
  };

  if (error) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <ModernPageHeader
          title="My Patients"
          description="Unable to load patient data"
          icon={User}
          variant="danger"
        />
        <ModernEmptyState
          title="Error Loading Patients"
          description="There was an error loading your patient data. Please try again."
          icon={User}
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
        title="My Patients"
        description="Manage your assigned patients and their care history"
        icon={Users}
        variant="primary"
        stats={[
          { label: "Total Patients", value: stats.totalPatients },
          { label: "Active", value: stats.activePatients },
        ]}
      />

      {/* Modern Stats Cards - Mobile Responsive Grid */}
      <div className="grid gap-4 sm:gap-6 grid-cols-2 lg:grid-cols-4">
        <ModernStatsCard
          title="Total Patients"
          value={stats.totalPatients}
          description="Under your care"
          icon={Users}
          variant="primary"
        />
        
        <ModernStatsCard
          title="Active Patients"
          value={stats.activePatients}
          description="Currently active"
          icon={UserCheck}
          variant="success"
        />
        
        <ModernStatsCard
          title="New This Month"
          value={stats.newPatientsThisMonth}
          description="Recently assigned"
          icon={TrendingUp}
          variant="info"
        />
        
        <ModernStatsCard
          title="Upcoming Visits"
          value={stats.upcomingAppointments}
          description="Scheduled ahead"
          icon={Calendar}
          variant="warning"
        />
      </div>

      {/* Search and Filters - Mobile Responsive */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md w-full">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search patients by name, email, or phone..."
            value={filters.searchTerm || ""}
            onChange={(e) => updateFilters({ searchTerm: e.target.value })}
            className="pl-10"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Suspense fallback={<div className="w-8 h-8 bg-gray-200 rounded animate-pulse" />}>
            <PatientFilters
              filters={filters}
              onFiltersChange={updateFilters}
              onReset={resetFilters}
            />
          </Suspense>
          
          <div className="text-sm text-muted-foreground hidden sm:block">
            {patients.length} patients
          </div>
        </div>
      </div>

      {/* Patients List - Modern Card Layout */}
      <ModernSectionCard
        title="Patient List"
        description={`${patients.length} patients in your care`}
        icon={User}
        variant="secondary"
        className="min-h-96"
      >
        {isLoading ? (
          <ModernLoadingState 
            title="Loading patients..." 
            description="Please wait while we fetch your patient data"
          />
        ) : patients.length === 0 ? (
          <ModernEmptyState
            title={filters.searchTerm ? "No patients found" : "No patients assigned"}
            description={
              filters.searchTerm
                ? "Try adjusting your search criteria or filters"
                : "You haven't been assigned any patients yet"
            }
            icon={User}
            action={
              filters.searchTerm
                ? {
                    label: "Clear Search",
                    onClick: resetFilters,
                  }
                : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            {/* Mobile: Stack cards, Desktop: Can use grid if needed */}
            <div className="grid gap-4 sm:gap-6">
              {patients.map((patient) => (
                <Suspense 
                  key={patient.patientId}
                  fallback={
                    <div className="h-24 bg-gray-100 rounded-xl animate-pulse" />
                  }
                >
                  <PatientListItem
                    patient={patient}
                    onViewDetails={handleViewPatientDetails}
                  />
                </Suspense>
              ))}
            </div>

            {/* Load More / Pagination could be added here if needed */}
            {patients.length >= 20 && (
              <div className="flex justify-center pt-6">
                <Button variant="outline" size="sm">
                  Load More Patients
                </Button>
              </div>
            )}
          </div>
        )}
      </ModernSectionCard>

      {/* Quick Actions - Mobile Bottom Navigation Style */}
      <div className="fixed bottom-4 right-4 sm:relative sm:bottom-auto sm:right-auto">
        <Button
          size="sm"
          className="rounded-full shadow-lg bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
          onClick={() => router.push("/staff/appointments")}
        >
          <Activity className="h-4 w-4 mr-2" />
          <span className="hidden sm:inline">View Appointments</span>
          <span className="sm:hidden">Appointments</span>
        </Button>
      </div>
    </div>
  );
}
