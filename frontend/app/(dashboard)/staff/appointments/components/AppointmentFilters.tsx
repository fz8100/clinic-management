"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Filter, X, Check, Calendar } from "lucide-react";
import type { AppointmentFilters } from "../../types";

interface AppointmentFiltersProps {
  filters: AppointmentFilters & { type?: string };
  onFiltersChange: (filters: Partial<AppointmentFilters & { type?: string }>) => void;
  onReset: () => void;
}

const AppointmentFiltersComponent: React.FC<AppointmentFiltersProps> = ({
  filters,
  onFiltersChange,
  onReset,
}) => {
  const appointmentStatusOptions = [
    { value: "scheduled", label: "Scheduled", color: "bg-amber-100 text-amber-700" },
    { value: "confirmed", label: "Confirmed", color: "bg-blue-100 text-blue-700" },
    { value: "in-progress", label: "In Progress", color: "bg-purple-100 text-purple-700" },
    { value: "completed", label: "Completed", color: "bg-green-100 text-green-700" },
    { value: "cancelled", label: "Cancelled", color: "bg-red-100 text-red-700" },
    { value: "no-show", label: "No Show", color: "bg-gray-100 text-gray-700" },
  ];

  const appointmentTypeOptions = [
    { value: "consultation", label: "Consultation" },
    { value: "follow-up", label: "Follow-up" },
    { value: "checkup", label: "Checkup" },
    { value: "procedure", label: "Procedure" },
    { value: "emergency", label: "Emergency" },
  ];

  const hasActiveFilters = 
    (filters.status && filters.status.length > 0) ||
    (filters.type && filters.type.length > 0);

  const activeFilterCount = 
    (filters.status?.length || 0) +
    (filters.type?.length || 0);

  const toggleAppointmentStatus = (status: string) => {
    const currentStatuses = filters.status || [];
    const newStatuses = currentStatuses.includes(status)
      ? currentStatuses.filter((s: string) => s !== status)
      : [...currentStatuses, status];
    
    onFiltersChange({ status: newStatuses });
  };

  const toggleAppointmentType = (type: string) => {
    const currentTypes = filters.type || [];
    const newTypes = currentTypes.includes(type)
      ? currentTypes.filter((t: string) => t !== type)
      : [...currentTypes, type];
    
    onFiltersChange({ type: newTypes });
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
              <h4 className="font-medium text-sm flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Filter Appointments
              </h4>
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

            {/* Appointment Status Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Status</label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {appointmentStatusOptions.map((option) => {
                  const isSelected = filters.status?.includes(option.value) || false;
                  
                  return (
                    <div
                      key={option.value}
                      className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded"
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
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${option.color} border-current`}
                      >
                        {option.label}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Appointment Type Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Type</label>
              <div className="space-y-2">
                {appointmentTypeOptions.map((option) => {
                  const isSelected = filters.type?.includes?.(option.value) || false;
                  
                  return (
                    <div
                      key={option.value}
                      className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded"
                      onClick={() => toggleAppointmentType(option.value)}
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
                      <span className="text-sm capitalize">{option.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Date Range Filter - Future Enhancement */}
            <div className="space-y-2 opacity-50">
              <label className="text-sm font-medium text-gray-700">Date Range</label>
              <p className="text-xs text-gray-500">Coming soon - Custom date range filtering</p>
            </div>

            {/* Filter Summary */}
            {hasActiveFilters && (
              <div className="pt-2 border-t">
                <div className="text-xs text-gray-500 mb-2">Active Filters:</div>
                <div className="flex flex-wrap gap-1">
                  {filters.status?.map((status: string) => (
                    <Badge key={status} variant="secondary" className="text-xs">
                      {appointmentStatusOptions.find(opt => opt.value === status)?.label || status}
                    </Badge>
                  ))}
                  {filters.type?.map?.((type: string) => (
                    <Badge key={type} variant="secondary" className="text-xs">
                      {appointmentTypeOptions.find(opt => opt.value === type)?.label || type}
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

export default AppointmentFiltersComponent;