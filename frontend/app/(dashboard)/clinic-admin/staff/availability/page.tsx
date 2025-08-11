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
import { UserCheck, Clock, Calendar, Eye, AlertTriangle, Users, Activity, CalendarCheck, AlertCircle, ArrowLeft, RefreshCw, Loader2 } from "lucide-react";
import {
  CalendarDateRangeIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import BlockCard from "@/components/ui/block-card";
import { ModernPageHeader, ModernSectionCard, ModernStatsCard } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme } from '@/lib/designSystem';
import { useTranslation } from "@/hooks/useTranslation";

export default function StaffAvailabilityPage() {
  const router = useRouter();
  const store = useAppStore();
  const { t } = useTranslation();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);

  // Get today's staff availability overview with optimized caching
  const {
    data: dailyOverviewData,
    isLoading,
    error,
  } = useGetDailyOverviewQuery(
    { clinicId: clinicId || "", date: new Date().toISOString().split("T")[0] },
    {
      skip: !clinicId,
      // Smart polling - only poll if data is older than 2 minutes
      pollingInterval: 2 * 60 * 1000, // 2 minutes
      // Refetch when tab regains focus for better UX
      refetchOnFocus: true,
    }
  );

  // Prefetch related data and warm cache on mount
  useEffect(() => {
    if (clinicId) {
      // Prefetch dashboard data in background
      prefetchDashboardData(store as any, clinicId);

      // Warm cache with likely-needed data
      warmCache(store as any, clinicId, user?.userId);
    }
  }, [clinicId, user?.userId, store]);

  // Redirect if not clinic admin
  if (userRole !== "clinic_admin") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            {t('STAFF_AVAILABILITY.ACCESS_DENIED')}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('STAFF_AVAILABILITY.NO_PERMISSION')}
          </p>
        </div>
      </div>
    );
  }

  const currentDate = new Date();
  const formattedDate = currentDate.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title={t('STAFF_AVAILABILITY.STAFF_AVAILABILITY_OVERVIEW')}
        description={t('STAFF_AVAILABILITY.COMPLETE_OVERVIEW_DESCRIPTION', { date: formattedDate })}
        icon={CalendarCheck}
        variant="primary"
        actions={
          <Button 
            variant="outline" 
            onClick={() => router.push("/clinic-admin")}
            className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t('STAFF_AVAILABILITY.BACK_TO_DASHBOARD')}
          </Button>
        }
        stats={dailyOverviewData ? [
          { 
            label: t('STAFF_AVAILABILITY.TOTAL_STAFF'), 
            value: dailyOverviewData.totalStaff,
            icon: Users
          },
          { 
            label: t('STAFF_AVAILABILITY.WITH_AVAILABILITY'), 
            value: dailyOverviewData.totalWithAvailability,
            trend: dailyOverviewData.totalWithAvailability > 0 ? "up" : "neutral",
            icon: Clock
          },
          { 
            label: t('STAFF_AVAILABILITY.TODAYS_APPOINTMENTS'), 
            value: dailyOverviewData.totalAppointments,
            trend: "up",
            icon: Calendar
          },
          { 
            label: t('STAFF_AVAILABILITY.MISSING_AVAILABILITY'), 
            value: dailyOverviewData.totalStaff - dailyOverviewData.totalWithAvailability,
            trend: (dailyOverviewData.totalStaff - dailyOverviewData.totalWithAvailability) > 0 ? "down" : "neutral",
            icon: AlertTriangle
          }
        ] : []}
      />

      {/* Stats are now integrated into the header */}

      {/* Modern Staff Availability List */}
      <ModernSectionCard 
        title={t('STAFF_AVAILABILITY.STAFF_AVAILABILITY_DETAILS')}
        description={t('STAFF_AVAILABILITY.DETAILED_VIEW_DESCRIPTION', { date: formattedDate })}
        icon={Activity}
        actions={
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.location.reload()}
            className="h-9 px-4 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            {t('STAFF_AVAILABILITY.REFRESH')}
          </Button>
        }
      >
        <div className="p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {t('STAFF_AVAILABILITY.LOADING_STAFF_AVAILABILITY')}
                </h3>
                <p className="text-sm text-gray-600">
                  {t('STAFF_AVAILABILITY.LOADING_DESCRIPTION')}
                </p>
              </div>  
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="h-10 w-10 text-red-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                {t('STAFF_AVAILABILITY.ERROR_LOADING_AVAILABILITY')}
              </h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                {t('STAFF_AVAILABILITY.ERROR_LOADING_DESCRIPTION')}
              </p>
              <Button 
                onClick={() => window.location.reload()}
                className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                {t('STAFF_AVAILABILITY.TRY_AGAIN')}
              </Button>
            </div>
          ) : dailyOverviewData?.staffOverview &&
            dailyOverviewData.staffOverview.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {dailyOverviewData.staffOverview.map((staff, index) => (
                <div
                  key={staff.staffId}
                  className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="space-y-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-4 flex-1">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                          {staff.staffName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">
                            {staff.staffName}
                          </h3>
                          <p className="text-sm text-gray-600 font-medium">
                            {staff.specialization || t('STAFF_AVAILABILITY.GENERAL_STAFF')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-flex items-center px-3 py-2 rounded-full text-xs font-bold shadow-sm ${
                            staff.hasAvailabilitySet
                              ? "bg-green-100 text-green-800 border border-green-300"
                              : "bg-amber-100 text-amber-800 border border-amber-300"
                          }`}
                        >
                          <div className={`w-2 h-2 rounded-full mr-2 ${
                            staff.hasAvailabilitySet ? 'bg-green-500' : 'bg-amber-500'
                          }`}></div>
                          {staff.hasAvailabilitySet ? t('STAFF_AVAILABILITY.AVAILABLE_TODAY') : t('STAFF_AVAILABILITY.NO_SCHEDULE_SET')}
                        </span>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="text-sm font-bold text-gray-900 mb-3 flex items-center">
                        <Activity className="h-4 w-4 mr-2 text-blue-600" />
                        {t('STAFF_AVAILABILITY.TODAYS_SUMMARY')}
                      </h4>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center">
                          <div className="text-lg font-bold text-blue-600">
                            {staff.totalAppointments}
                          </div>
                          <div className="text-xs text-gray-600 font-medium">
                            {t('STAFF_AVAILABILITY.APPOINTMENTS')}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-lg font-bold text-emerald-600">
                            {staff.timeSlots.filter((slot) => slot.isAvailable).length}
                          </div>
                          <div className="text-xs text-gray-600 font-medium">
                            {t('STAFF_AVAILABILITY.AVAILABLE_SLOTS')}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-gray-600 font-medium mb-1">
                            {t('STAFF_AVAILABILITY.LAST_UPDATED')}
                          </div>
                          <div className="text-xs text-gray-800 font-semibold">
                            {staff.lastUpdated
                              ? new Date(staff.lastUpdated).toLocaleTimeString('en-US', { 
                                  hour: '2-digit', 
                                  minute: '2-digit',
                                  hour12: true 
                                })
                              : t('STAFF_AVAILABILITY.NEVER')}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-gray-900 mb-3 flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-emerald-600" />
                        {t('STAFF_AVAILABILITY.AVAILABLE_TIME_SLOTS')}
                      </h4>
                      {staff.hasAvailabilitySet &&
                      staff.timeSlots.length > 0 ? (
                        <div className="space-y-3">
                          {staff.timeSlots.filter((slot) => slot.isAvailable).length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {staff.timeSlots
                                .filter((slot) => slot.isAvailable)
                                .map((slot, slotIndex) => (
                                  <span
                                    key={slotIndex}
                                    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"
                                  >
                                    <Clock className="h-3 w-3 mr-1" />
                                    {slot.startTime} - {slot.endTime}
                                  </span>
                                ))}
                            </div>
                          ) : (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
                              <AlertCircle className="h-5 w-5 text-red-500 mx-auto mb-2" />
                              <span className="text-sm font-medium text-red-800">
                                {t('STAFF_AVAILABILITY.NO_AVAILABLE_SLOTS_TODAY')}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
                          <AlertTriangle className="h-6 w-6 text-amber-500 mx-auto mb-2" />
                          <p className="text-sm font-medium text-amber-800 mb-1">
                            {t('STAFF_AVAILABILITY.AVAILABILITY_NOT_SET')}
                          </p>
                          <p className="text-xs text-amber-700">
                            {t('STAFF_AVAILABILITY.AVAILABILITY_NOT_CONFIGURED')}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-gray-200">
                      <Button
                        size="sm"
                        onClick={() =>
                          router.push(
                            `/clinic-admin/staff/schedule/${staff.staffId}`
                          )
                        }
                        className="w-full h-10 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        {t('STAFF_AVAILABILITY.VIEW_FULL_WEEKLY_SCHEDULE')}
                      </Button>
                    </div>
                  </div>

                  {staff.availabilityNotes && (
                    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-blue-900 mb-1">
                            {t('STAFF_AVAILABILITY.SPECIAL_NOTES')}
                          </p>
                          <p className="text-sm text-blue-800 leading-relaxed">
                            {staff.availabilityNotes}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                <UserCheck className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                {t('STAFF_AVAILABILITY.NO_STAFF_MEMBERS_FOUND')}
              </h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                {t('STAFF_AVAILABILITY.NO_STAFF_CONFIGURED_DESCRIPTION')}
              </p>
              <Button 
                onClick={() => router.push('/clinic-admin/staff/new')}
                className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
              >
                <Users className="h-4 w-4 mr-2" />
                {t('STAFF_AVAILABILITY.ADD_FIRST_STAFF_MEMBER')}
              </Button>
            </div>
          )}
        </div>
      </ModernSectionCard>
    </div>
  );
}
