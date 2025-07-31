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
import { ModernPageHeader, ModernSectionCard, ModernStatsCard } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme } from '@/lib/designSystem';
import { Button } from "@/components/ui/button";
import {
  UserCheck,
  Clock,
  Calendar,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  Loader2,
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
    <div className="flex-1 space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title={`${staffMember ? `${staffMember.firstName} ${staffMember.lastName}` : 'Staff Member'} Weekly Schedule`}
        description="View detailed weekly availability and appointment schedule for this staff member"
        icon={Calendar}
        variant="primary"
        breadcrumb={[
          { label: "Staff Management", href: "/clinic-admin/staff" },
          { label: "Weekly Schedule" }
        ]}
        actions={
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Staff
          </Button>
        }
        stats={availabilityData?.availability ? [
          { 
            label: "Days Set", 
            value: availabilityData.availability.length,
            trend: availabilityData.availability.length > 5 ? "up" : "neutral",
            icon: Calendar
          },
          { 
            label: "Available Slots", 
            value: availabilityData.availability.reduce((total, day) => 
              total + day.timeSlots.filter(slot => slot.isAvailable).length, 0
            ),
            trend: "up",
            icon: Clock
          },
          { 
            label: "Days Not Set", 
            value: 7 - availabilityData.availability.length,
            trend: (7 - availabilityData.availability.length) > 0 ? "down" : "neutral",
            icon: AlertTriangle
          }
        ] : []}
      />

      {/* Modern Staff Info Card */}
      {staffMember && (
        <ModernSectionCard 
          title="Staff Member Details"
          description="Basic information about the staff member and their role"
          icon={UserCheck}
        >
          <div className="p-6">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
                <span className="text-xl font-bold text-white">
                  {staffMember.firstName.charAt(0)}{staffMember.lastName.charAt(0)}
                </span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {staffMember.firstName} {staffMember.lastName}
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                      {staffMember.specialization || 'General Staff'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 font-medium">
                    📧 {staffMember.email}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </ModernSectionCard>
      )}

      {/* Modern Week Navigation & Schedule */}
      <ModernSectionCard 
        title="Weekly Schedule"
        description={`Schedule overview for the week of ${formatWeekRange()}`}
        icon={Calendar}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateWeek('prev')}
              className="h-9 px-4 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={goToCurrentWeek}
              className="h-9 px-4 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateWeek('next')}
              className="h-9 px-4 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        }
      >
        <div className="p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
                  <Clock className="h-8 w-8 animate-spin text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Loading Weekly Schedule
                </h3>
                <p className="text-sm text-gray-600">
                  Please wait while we fetch the availability data...
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="h-10 w-10 text-red-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Error Loading Schedule
              </h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Unable to load staff schedule information. This could be due to a network issue or server problem.
              </p>
              <Button 
                onClick={() => window.location.reload()}
                className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
              >
                Try Again
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {weekDates.map((date, index) => {
                const dayAvailability = getDayAvailability(date);
                const dayName = dayNames[date.getDay()];
                const isCurrentDay = isToday(date);
                
                return (
                  <div 
                    key={date.toISOString()}
                    className={`p-6 border-2 rounded-xl transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
                      isCurrentDay 
                        ? 'border-blue-300 bg-gradient-to-br from-blue-50 to-blue-100 shadow-md' 
                        : 'border-gray-200 bg-white hover:border-blue-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className={`text-lg font-bold mb-1 ${isCurrentDay ? 'text-blue-900' : 'text-gray-900'}`}>
                          {dayName}
                        </h4>
                        <p className={`text-sm font-medium ${isCurrentDay ? 'text-blue-700' : 'text-gray-600'}`}>
                          {date.toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </p>
                      </div>
                      {isCurrentDay && (
                        <span className="text-xs bg-blue-600 text-white px-3 py-1 rounded-full font-semibold shadow-sm">
                          TODAY
                        </span>
                      )}
                    </div>

                    <div className="space-y-4">
                      {dayAvailability ? (
                        <div>
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                            <span className="text-sm font-bold text-emerald-800">Available Slots</span>
                          </div>
                          <div className="space-y-2">
                            {dayAvailability.timeSlots
                              .filter(slot => slot.isAvailable)
                              .map((slot, slotIndex) => (
                                <div 
                                  key={slotIndex}
                                  className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-between shadow-sm"
                                >
                                  <Clock className="h-3 w-3 mr-2" />
                                  <span>{slot.startTime} - {slot.endTime}</span>
                                </div>
                              ))}
                            {dayAvailability.timeSlots.filter(slot => slot.isAvailable).length === 0 && (
                              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
                                <AlertTriangle className="h-4 w-4 text-amber-600 mx-auto mb-1" />
                                <p className="text-sm font-medium text-amber-800">No available slots</p>
                              </div>
                            )}
                          </div>
                          {dayAvailability.notes && (
                            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                              <p className="text-sm font-bold text-blue-900 mb-1">📝 Notes:</p>
                              <p className="text-sm text-blue-800">{dayAvailability.notes}</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
                          <AlertTriangle className="h-5 w-5 text-orange-600 mx-auto mb-2" />
                          <span className="text-sm font-medium text-orange-800">Schedule Not Set</span>
                          <p className="text-xs text-orange-700 mt-1">No availability configured for this day</p>
                        </div>
                      )}
                    </div>

                    {/* Unavailable slots */}
                    {dayAvailability && dayAvailability.timeSlots.some(slot => !slot.isAvailable) && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          <span className="text-sm font-bold text-red-800">Unavailable</span>
                        </div>
                        <div className="space-y-2">
                          {dayAvailability.timeSlots
                            .filter(slot => !slot.isAvailable)
                            .map((slot, slotIndex) => (
                              <div 
                                key={slotIndex}
                                className="bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded-lg text-sm font-medium flex items-center shadow-sm"
                              >
                                <Clock className="h-3 w-3 mr-2" />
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
        </div>
      </ModernSectionCard>

      {/* Modern Summary Stats - removed as they're now in the header */}
    </div>
  );
}