"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useGetStaffAvailabilityQuery } from "@/store/api/staffAvailabilityApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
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
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";

interface PageProps {
  params: {
    staffId: string;
  };
}

export default function StaffWeeklySchedulePage({ params }: PageProps) {
  const router = useRouter();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);

  const [currentWeekStart, setCurrentWeekStart] = React.useState(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diff = today.getDate() - dayOfWeek;
    return new Date(today.setDate(diff));
  });

  // Generate week dates
  const weekDates = useMemo(() => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(currentWeekStart);
      date.setDate(currentWeekStart.getDate() + i);
      dates.push(date);
    }
    return dates;
  }, [currentWeekStart]);

  const startDate = weekDates[0].toISOString().split('T')[0];
  const endDate = weekDates[6].toISOString().split('T')[0];

  // Get staff information
  const { data: staffData } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    { skip: !clinicId }
  );

  // Get staff availability for the week
  const { data: availabilityData, isLoading, error } = useGetStaffAvailabilityQuery(
    {
      staffId: params.staffId,
      startDate,
      endDate,
    }
  );

  // Find the specific staff member
  const staffMember = useMemo(() => {
    return staffData?.users?.find(s => s.userId === params.staffId);
  }, [staffData, params.staffId]);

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

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(currentWeekStart.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeekStart(newDate);
  };

  const goToCurrentWeek = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diff = today.getDate() - dayOfWeek;
    setCurrentWeekStart(new Date(today.setDate(diff)));
  };

  const formatWeekRange = () => {
    const start = weekDates[0].toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
    const end = weekDates[6].toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric' 
    });
    return `${start} - ${end}`;
  };

  const getDayAvailability = (date: Date) => {
    const dateString = date.toISOString().split('T')[0];
    return availabilityData?.availability?.find(
      av => av.date === dateString
    );
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {staffMember ? `${staffMember.firstName} ${staffMember.lastName}` : 'Staff Member'} Schedule
            </h1>
            <p className="text-muted-foreground">
              Weekly availability and appointment schedule
            </p>
          </div>
        </div>
      </div>

      {/* Staff Info Card */}
      {staffMember && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <UserCheck className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">
                  {staffMember.firstName} {staffMember.lastName}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {staffMember.specialization || 'General'} • {staffMember.email}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Week Navigation */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Weekly Schedule</CardTitle>
              <CardDescription>{formatWeekRange()}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateWeek('prev')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={goToCurrentWeek}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateWeek('next')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Clock className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Loading schedule...</span>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <AlertTriangle className="mx-auto h-12 w-12 text-red-500" />
              <h3 className="mt-2 text-sm font-medium text-foreground">
                Error Loading Schedule
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Unable to load staff schedule information.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {weekDates.map((date, index) => {
                const dayAvailability = getDayAvailability(date);
                const dayName = dayNames[date.getDay()];
                const isCurrentDay = isToday(date);
                
                return (
                  <div 
                    key={date.toISOString()}
                    className={`p-4 border rounded-lg ${
                      isCurrentDay 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border bg-background'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className={`font-medium ${isCurrentDay ? 'text-primary' : 'text-foreground'}`}>
                          {dayName}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {date.toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </p>
                      </div>
                      {isCurrentDay && (
                        <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded-full">
                          Today
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      {dayAvailability ? (
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Clock className="h-3 w-3 text-green-600" />
                            <span className="text-xs font-medium text-green-600">Available</span>
                          </div>
                          <div className="space-y-1">
                            {dayAvailability.timeSlots
                              .filter(slot => slot.isAvailable)
                              .map((slot, slotIndex) => (
                                <div 
                                  key={slotIndex}
                                  className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded flex items-center justify-between"
                                >
                                  <span>{slot.startTime} - {slot.endTime}</span>
                                </div>
                              ))}
                            {dayAvailability.timeSlots.filter(slot => slot.isAvailable).length === 0 && (
                              <p className="text-xs text-muted-foreground">No available slots</p>
                            )}
                          </div>
                          {dayAvailability.notes && (
                            <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
                              <p className="font-medium text-foreground mb-1">Notes:</p>
                              <p className="text-muted-foreground">{dayAvailability.notes}</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-3 w-3 text-orange-600" />
                          <span className="text-xs text-orange-600">Not set</span>
                        </div>
                      )}
                    </div>

                    {/* Unavailable slots */}
                    {dayAvailability && dayAvailability.timeSlots.some(slot => !slot.isAvailable) && (
                      <div className="mt-3 pt-3 border-t">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-3 w-3 text-red-600" />
                          <span className="text-xs font-medium text-red-600">Unavailable</span>
                        </div>
                        <div className="space-y-1">
                          {dayAvailability.timeSlots
                            .filter(slot => !slot.isAvailable)
                            .map((slot, slotIndex) => (
                              <div 
                                key={slotIndex}
                                className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded"
                              >
                                {slot.startTime} - {slot.endTime}
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      {availabilityData?.availability && (
        <Card>
          <CardHeader>
            <CardTitle>Week Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-foreground">
                  {availabilityData.availability.length}
                </div>
                <div className="text-sm text-muted-foreground">Days with Availability Set</div>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {availabilityData.availability.reduce((total, day) => 
                    total + day.timeSlots.filter(slot => slot.isAvailable).length, 0
                  )}
                </div>
                <div className="text-sm text-muted-foreground">Available Slots</div>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {availabilityData.availability.reduce((total, day) => 
                    total + day.timeSlots.filter(slot => !slot.isAvailable).length, 0
                  )}
                </div>
                <div className="text-sm text-muted-foreground">Unavailable Slots</div>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-foreground">
                  {7 - availabilityData.availability.length}
                </div>
                <div className="text-sm text-muted-foreground">Days Not Set</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}