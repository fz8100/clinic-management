"use client";

import React, { useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector, useAppStore } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useGetDailyOverviewQuery } from "@/store/api/staffAvailabilityApi";
import { prefetchDashboardData, warmCache } from "@/store/hydration";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  UserCheck,
  Clock,
  Calendar,
  Eye,
  AlertTriangle,
} from "lucide-react";

export default function StaffAvailabilityPage() {
  const router = useRouter();
  const store = useAppStore();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);

  // Get today's staff availability overview with optimized caching
  const { data: dailyOverviewData, isLoading, error } = useGetDailyOverviewQuery(
    { clinicId: clinicId || "", date: new Date().toISOString().split('T')[0] },
    { 
      skip: !clinicId,
      // Smart polling - only poll if data is older than 2 minutes
      pollingInterval: 2 * 60 * 1000, // 2 minutes
      // Skip polling if browser tab is not visible
      skipPollingIfUnfocused: true,
    }
  );

  // Prefetch related data and warm cache on mount
  useEffect(() => {
    if (clinicId) {
      // Prefetch dashboard data in background
      prefetchDashboardData(store, clinicId);
      
      // Warm cache with likely-needed data
      warmCache(store, clinicId, user?.userId);
    }
  }, [clinicId, user?.userId, store]);

  // Redirect if not clinic admin
  if (userRole !== "clinic_admin") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  const currentDate = new Date();
  const formattedDate = currentDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Staff Availability</h1>
          <p className="text-muted-foreground">
            Complete staff availability overview for {formattedDate}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push('/clinic-admin')}
        >
          Back to Dashboard
        </Button>
      </div>

      {/* Stats Cards */}
      {dailyOverviewData && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <UserCheck className="h-4 w-4 text-blue-600" />
                <div className="ml-2">
                  <p className="text-2xl font-bold">{dailyOverviewData.totalStaff}</p>
                  <p className="text-xs text-muted-foreground">Total Staff</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <Clock className="h-4 w-4 text-green-600" />
                <div className="ml-2">
                  <p className="text-2xl font-bold">{dailyOverviewData.totalWithAvailability}</p>
                  <p className="text-xs text-muted-foreground">Set Availability</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <Calendar className="h-4 w-4 text-orange-600" />
                <div className="ml-2">
                  <p className="text-2xl font-bold">{dailyOverviewData.totalAppointments}</p>
                  <p className="text-xs text-muted-foreground">Today's Appointments</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <div className="ml-2">
                  <p className="text-2xl font-bold">
                    {dailyOverviewData.totalStaff - dailyOverviewData.totalWithAvailability}
                  </p>
                  <p className="text-xs text-muted-foreground">Missing Availability</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Staff Availability List */}
      <Card>
        <CardHeader>
          <CardTitle>All Staff Availability</CardTitle>
          <CardDescription>
            Detailed view of each staff member's availability and schedule for today
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Clock className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Loading staff availability...</span>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <AlertTriangle className="mx-auto h-12 w-12 text-red-500" />
              <h3 className="mt-2 text-sm font-medium text-foreground">
                Error Loading Data
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Unable to load staff availability information.
              </p>
              <Button 
                className="mt-4"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          ) : dailyOverviewData?.staffOverview && dailyOverviewData.staffOverview.length > 0 ? (
            <div className="space-y-4">
              {dailyOverviewData.staffOverview.map((staff) => (
                <div 
                  key={staff.staffId}
                  className="p-6 border rounded-lg bg-background hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-foreground">
                            {staff.staffName}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {staff.specialization} • {staff.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              staff.hasAvailabilitySet
                                ? "bg-green-100 text-green-700"
                                : "bg-orange-100 text-orange-700"
                            }`}
                          >
                            {staff.hasAvailabilitySet ? "Available" : "Not Set"}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => router.push(`/clinic-admin/staff/schedule/${staff.staffId}`)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Weekly Schedule
                          </Button>
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <h4 className="text-sm font-medium text-foreground mb-2">
                            Today's Summary
                          </h4>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Appointments:</span>
                              <span className="text-foreground font-medium">
                                {staff.totalAppointments}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Available Slots:</span>
                              <span className="text-foreground">
                                {staff.timeSlots.filter(slot => slot.isAvailable).length}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Last Updated:</span>
                              <span className="text-foreground">
                                {staff.lastUpdated 
                                  ? new Date(staff.lastUpdated).toLocaleTimeString()
                                  : 'Never'
                                }
                              </span>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 className="text-sm font-medium text-foreground mb-2">
                            Available Time Slots
                          </h4>
                          {staff.hasAvailabilitySet && staff.timeSlots.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {staff.timeSlots
                                .filter(slot => slot.isAvailable)
                                .map((slot, slotIndex) => (
                                  <span 
                                    key={slotIndex}
                                    className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-md"
                                  >
                                    {slot.startTime} - {slot.endTime}
                                  </span>
                                ))}
                              {staff.timeSlots.filter(slot => slot.isAvailable).length === 0 && (
                                <span className="text-xs text-muted-foreground">
                                  No available slots
                                </span>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              Availability not set for today
                            </p>
                          )}
                        </div>
                      </div>

                      {staff.availabilityNotes && (
                        <div className="mt-4 p-3 bg-muted/50 rounded-md">
                          <p className="text-sm font-medium text-foreground mb-1">Notes:</p>
                          <p className="text-sm text-muted-foreground">
                            {staff.availabilityNotes}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-sm font-medium text-foreground">
                No Staff Members Found
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                There are no active staff members in your clinic.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}