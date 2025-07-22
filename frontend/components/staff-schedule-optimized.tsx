/**
 * Enhanced Staff Schedule Component with RTK Query Optimizations
 * 
 * This component demonstrates the benefits of:
 * - Optimistic updates
 * - Cache hydration
 * - Smart polling
 * - Background prefetching
 * - Selective cache invalidation
 */

"use client";

import React, { useState, useEffect } from "react";
import { useAppSelector, useAppStore } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import { 
  useGetDailyOverviewQuery, 
  useCreateStaffAvailabilityMutation,
  useDeleteStaffAvailabilityMutation
} from "@/store/api/staffAvailabilityApi";
import { warmCache, invalidateRelatedData } from "@/store/hydration";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TimeSlot } from "@/store/api/staffAvailabilityApi";

interface StaffScheduleOptimizedProps {
  staffId: string;
  date: string;
}

export default function StaffScheduleOptimized({ 
  staffId, 
  date 
}: StaffScheduleOptimizedProps) {
  const store = useAppStore();
  const clinicId = useAppSelector(selectUserClinic);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);

  // Optimized query with smart caching
  const { 
    data: dailyOverview, 
    isLoading, 
    error,
    refetch 
  } = useGetDailyOverviewQuery(
    { clinicId: clinicId || "", date },
    {
      skip: !clinicId,
      // Poll every 2 minutes, but only when tab is focused
      pollingInterval: 2 * 60 * 1000,
      skipPollingIfUnfocused: true,
      // Refetch when user comes back to tab
      refetchOnFocus: true,
      // Keep cache fresh for 1 minute
      refetchOnMountOrArgChange: 60,
    }
  );

  // Mutations with optimistic updates
  const [createAvailability, { isLoading: isCreating }] = useCreateStaffAvailabilityMutation();
  const [deleteAvailability, { isLoading: isDeleting }] = useDeleteStaffAvailabilityMutation();

  // Cache warming on mount
  useEffect(() => {
    if (clinicId) {
      warmCache(store, clinicId, staffId);
    }
  }, [clinicId, staffId, store]);

  // Handle creating availability with optimistic updates
  const handleCreateAvailability = async () => {
    if (!clinicId || timeSlots.length === 0) return;

    try {
      // This will trigger optimistic updates automatically
      await createAvailability({
        staffId,
        clinicId,
        date,
        timeSlots,
        notes: 'Set via optimized interface'
      }).unwrap();

      // Success feedback - UI already updated optimistically!
      console.log('✅ Availability created successfully');
      
      // Optional: Smart cache invalidation for related data
      invalidateRelatedData(store, 'staff', [staffId]);
      
    } catch (error) {
      // Error handling - optimistic updates already reverted
      console.error('❌ Failed to create availability:', error);
    }
  };

  // Handle deleting with optimistic updates
  const handleDeleteAvailability = async (availabilityId: string) => {
    if (!clinicId) return;

    try {
      // Enhanced delete with all required parameters for optimistic updates
      await deleteAvailability({
        availabilityId,
        staffId,
        date,
        clinicId
      }).unwrap();

      console.log('✅ Availability deleted successfully');
      
    } catch (error) {
      console.error('❌ Failed to delete availability:', error);
    }
  };

  // Add time slot locally (for demonstration)
  const addTimeSlot = () => {
    const newSlot: TimeSlot = {
      startTime: "09:00",
      endTime: "17:00",
      isAvailable: true
    };
    setTimeSlots([...timeSlots, newSlot]);
  };

  // Find staff member in daily overview
  const staffMember = dailyOverview?.staffOverview?.find(
    s => s.staffId === staffId
  );

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          {/* Skeleton loader - but with optimistic updates, this is rarely shown! */}
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-red-600 mb-4">Failed to load staff schedule</p>
          <Button onClick={() => refetch()} variant="outline">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {staffMember?.staffName || 'Staff Member'} Schedule
          <span className="text-sm font-normal text-muted-foreground ml-2">
            ({date})
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Availability Status - Updates instantly with optimistic updates */}
        <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
          <div>
            <p className="font-medium">Availability Status</p>
            <p className="text-sm text-muted-foreground">
              {staffMember?.hasAvailabilitySet ? 'Available' : 'Not Set'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Last Updated</p>
            <p className="text-sm">
              {staffMember?.lastUpdated 
                ? new Date(staffMember.lastUpdated).toLocaleTimeString()
                : 'Never'
              }
            </p>
          </div>
        </div>

        {/* Time Slots - Show optimistically updated data */}
        <div>
          <h4 className="font-medium mb-2">Current Time Slots</h4>
          <div className="space-y-2">
            {staffMember?.timeSlots?.map((slot, index) => (
              <div 
                key={index}
                className={`p-2 rounded border ${
                  slot.isAvailable 
                    ? 'bg-green-50 border-green-200' 
                    : 'bg-red-50 border-red-200'
                }`}
              >
                <span className="font-mono text-sm">
                  {slot.startTime} - {slot.endTime}
                </span>
                <span className={`ml-2 text-xs ${
                  slot.isAvailable ? 'text-green-700' : 'text-red-700'
                }`}>
                  {slot.isAvailable ? 'Available' : 'Unavailable'}
                </span>
              </div>
            )) || <p className="text-muted-foreground text-sm">No time slots set</p>}
          </div>
        </div>

        {/* Demo Controls */}
        <div className="flex gap-2 pt-4 border-t">
          <Button 
            onClick={addTimeSlot}
            variant="outline" 
            size="sm"
          >
            Add Time Slot
          </Button>
          
          <Button 
            onClick={handleCreateAvailability}
            disabled={isCreating || timeSlots.length === 0}
            size="sm"
          >
            {isCreating ? 'Creating...' : 'Save Availability'}
            {/* Notice: No loading state needed for UI updates due to optimistic updates! */}
          </Button>

          {staffMember?.hasAvailabilitySet && (
            <Button
              onClick={() => {
                // In a real implementation, you'd get the availabilityId from the data
                const availabilityId = 'example-id';
                handleDeleteAvailability(availabilityId);
              }}
              disabled={isDeleting}
              variant="destructive"
              size="sm"
            >
              {isDeleting ? 'Deleting...' : 'Clear Availability'}
            </Button>
          )}
        </div>

        {/* Benefits Notice */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h5 className="font-medium text-blue-900 mb-2">🚀 RTK Query Optimizations Active</h5>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>✅ <strong>Optimistic Updates:</strong> Changes appear instantly</li>
            <li>✅ <strong>Smart Polling:</strong> Auto-refresh every 2 minutes (when focused)</li>
            <li>✅ <strong>Cache Warming:</strong> Tomorrow's data preloaded</li>
            <li>✅ <strong>Selective Invalidation:</strong> Only updates related data</li>
            <li>✅ <strong>Error Recovery:</strong> Auto-reverts failed optimistic updates</li>
            <li>✅ <strong>Background Sync:</strong> Keeps cache fresh automatically</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}