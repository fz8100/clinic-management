"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Filter, X, Check } from "lucide-react";
import type { PatientFilters } from "../../types";

interface PatientFiltersProps {
  filters: PatientFilters;
  onFiltersChange: (filters: Partial<PatientFilters>) => void;
  onReset: () => void;
}

const PatientFilters: React.FC<PatientFiltersProps> = ({
  filters,
  onFiltersChange,
  onReset,
}) => {
  const appointmentStatusOptions = [
    { value: "scheduled", label: "Scheduled" },
    { value: "confirmed", label: "Confirmed" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
    { value: "no-show", label: "No Show" },
  ];

  const hasActiveFilters = 
    (filters.appointmentStatus && filters.appointmentStatus.length > 0) ||
    filters.hasUpcomingAppointments !== undefined;

  const activeFilterCount = 
    (filters.appointmentStatus?.length || 0) +
    (filters.hasUpcomingAppointments !== undefined ? 1 : 0);

  const toggleAppointmentStatus = (status: string) => {
    const currentStatuses = filters.appointmentStatus || [];
    const newStatuses = currentStatuses.includes(status)
      ? currentStatuses.filter(s => s !== status)
      : [...currentStatuses, status];
    
    onFiltersChange({ appointmentStatus: newStatuses });
  };

  const setUpcomingAppointments = (value: string) => {
    const hasUpcoming = value === "yes" ? true : value === "no" ? false : undefined;
    onFiltersChange({ hasUpcomingAppointments: hasUpcoming });
  };

  return (
    <div className="flex items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="relative"
          >
            <Filter className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <Badge
                variant="secondary"
                className="ml-2 px-1.5 py-0.5 text-xs bg-blue-500 text-white"
              >
                {activeFilterCount}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        
        <PopoverContent className="w-80 p-4" align="end">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-sm">Filter Patients</h4>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onReset}
                  className="h-auto p-1 text-xs"
                >
                  <X className="h-3 w-3 mr-1" />
                  Clear All
                </Button>
              )}
            </div>

            {/* Upcoming Appointments Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Upcoming Appointments</label>
              <Select
                value={
                  filters.hasUpcomingAppointments === true
                    ? "yes"
                    : filters.hasUpcomingAppointments === false
                    ? "no"
                    : "all"
                }
                onValueChange={setUpcomingAppointments}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All patients" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All patients</SelectItem>
                  <SelectItem value="yes">Has upcoming appointments</SelectItem>
                  <SelectItem value="no">No upcoming appointments</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Appointment Status Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Appointment Status</label>
              <div className="space-y-2">
                {appointmentStatusOptions.map((option) => {
                  const isSelected = filters.appointmentStatus?.includes(option.value) || false;
                  
                  return (
                    <div
                      key={option.value}
                      className="flex items-center space-x-2 cursor-pointer"
                      onClick={() => toggleAppointmentStatus(option.value)}
                    >
                      <div
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                          isSelected
                            ? "bg-blue-500 border-blue-500"
                            : "border-gray-300 hover:border-gray-400"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 text-white" />}
                      </div>
                      <span className="text-sm">{option.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Filter Summary */}
            {hasActiveFilters && (
              <div className="pt-2 border-t">
                <div className="text-xs text-gray-500 mb-2">Active Filters:</div>
                <div className="flex flex-wrap gap-1">
                  {filters.hasUpcomingAppointments !== undefined && (
                    <Badge variant="secondary" className="text-xs">
                      {filters.hasUpcomingAppointments ? "Has Upcoming" : "No Upcoming"}
                    </Badge>
                  )}
                  {filters.appointmentStatus?.map(status => (
                    <Badge key={status} variant="secondary" className="text-xs">
                      {appointmentStatusOptions.find(opt => opt.value === status)?.label || status}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default PatientFilters;