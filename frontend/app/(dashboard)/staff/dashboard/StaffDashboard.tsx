"use client";

import React from "react";
import { 
  Calendar, 
  Users, 
  Clock, 
  AlertTriangle, 
  TrendingUp,
  Activity,
  Bell,
  FileText,
  Heart,
  CheckCircle
} from "lucide-react";
import {
  ModernPageHeader,
  ModernSectionCard,
  ModernStatsCard,
} from "@/components/ui/modern/ModernComponents";
import { useStaffDashboard } from "../hooks/useStaffDashboard";
import { useGetAlertsQuery } from "@/store/api/alertsApi";
import { useAppSelector } from "@/hooks/redux";
import { selectCurrentUser } from "@/store/slices/authSlice";
import { useTranslation } from "@/hooks/useTranslation";

// Dashboard Charts Components
import { StaffAppointmentTrendsChart } from "./charts/StaffAppointmentTrendsChart";
import { StaffPerformanceChart } from "./charts/StaffPerformanceChart";
import { StaffAppointmentStatusChart } from "./charts/StaffAppointmentStatusChart";

// Dashboard Sections
import { TodayScheduleSection } from "./sections/TodayScheduleSection";
import { UpcomingAppointmentsSection } from "./sections/UpcomingAppointmentsSection";
import { QuickActionsSection } from "./sections/QuickActionsSection";
import { RecentPatientsSection } from "./sections/RecentPatientsSection";
import { AlertsSection } from "./sections/AlertsSection";

export const StaffDashboard: React.FC = () => {
  const { t } = useTranslation();
  const user = useAppSelector(selectCurrentUser);
  const {
    stats,
    appointments,
    metrics,
    isLoading,
    error,
    refetch
  } = useStaffDashboard();

  const {
    data: alertsData,
    isLoading: isLoadingAlerts
  } = useGetAlertsQuery({
    clinicId: user?.clinicId,
    onlyUnread: false
  });

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <AlertTriangle className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {t('DASHBOARD.ERROR_LOADING')}
          </h3>
          <p className="text-gray-600 mb-4">{t('DASHBOARD.ERROR_MESSAGE')}</p>
          <button
            onClick={refetch}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {t('DASHBOARD.RETRY')}
          </button>
        </div>
      </div>
    );
  }

  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 
    ? t('DASHBOARD.GOOD_MORNING') 
    : currentHour < 17 
      ? t('DASHBOARD.GOOD_AFTERNOON') 
      : t('DASHBOARD.GOOD_EVENING');

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <ModernPageHeader
        title={`${greeting}, ${user?.firstName || 'Staff Member'}`}
        description={t('DASHBOARD.STAFF_WELCOME_MESSAGE')}
        icon={Activity}
        variant="primary"
        stats={[
          {
            label: t('DASHBOARD.TODAYS_APPOINTMENTS'),
            value: stats?.todayAppointments || 0,
            icon: Calendar,
          },
          {
            label: t('DASHBOARD.COMPLETION_RATE'),
            value: `${stats?.completionRate || 0}%`,
            icon: TrendingUp,
          },
        ]}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <ModernStatsCard
          title={t('DASHBOARD.TODAY_APPOINTMENTS')}
          value={stats?.todayAppointments || 0}
          description={`${stats?.completedToday || 0} ${t('DASHBOARD.COMPLETED')}, ${stats?.pendingToday || 0} ${t('DASHBOARD.PENDING')}`}
          icon={Calendar}
          variant="primary"
          trend={
            stats?.todayAppointments && stats?.todayAppointments > 0
              ? { value: `${stats.completedToday}/${stats.todayAppointments}`, isPositive: true }
              : undefined
          }
        />

        <ModernStatsCard
          title={t('DASHBOARD.THIS_WEEK')}
          value={stats?.weeklyAppointments || 0}
          description={t('DASHBOARD.WEEKLY_APPOINTMENTS')}
          icon={Clock}
          variant="success"
          trend={
            stats?.completionRate
              ? { value: `${stats.completionRate}%`, isPositive: stats.completionRate > 75 }
              : undefined
          }
        />

        <ModernStatsCard
          title={t('DASHBOARD.TOTAL_PATIENTS')}
          value={metrics?.patients?.total || 0}
          description={`${metrics?.patients?.active || 0} ${t('DASHBOARD.ACTIVE')}`}
          icon={Users}
          variant="info"
          trend={
            metrics?.patients?.newThisMonth
              ? { value: `+${metrics.patients.newThisMonth} ${t('DASHBOARD.THIS_MONTH')}`, isPositive: true }
              : undefined
          }
        />

        <ModernStatsCard
          title={t('DASHBOARD.NEXT_APPOINTMENT')}
          value={stats?.nextAppointmentTime || t('DASHBOARD.NONE_SCHEDULED')}
          description={stats?.nextAppointmentDate || ''}
          icon={Bell}
          variant="warning"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Schedule & Appointments */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Schedule */}
          <TodayScheduleSection 
            appointments={appointments?.today || []}
            isLoading={isLoading}
          />

          {/* Charts Section */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Appointment Trends */}
            <ModernSectionCard
              title={t('DASHBOARD.APPOINTMENT_TRENDS')}
              description={t('DASHBOARD.LAST_7_DAYS')}
              icon={TrendingUp}
              variant="primary"
              loading={isLoading}
            >
              <StaffAppointmentTrendsChart 
                appointments={appointments?.today || []}
                weeklyAppointments={stats?.weeklyAppointments || 0}
              />
            </ModernSectionCard>

            {/* Appointment Status Distribution */}
            <ModernSectionCard
              title={t('DASHBOARD.APPOINTMENT_STATUS')}
              description={t('DASHBOARD.CURRENT_DISTRIBUTION')}
              icon={CheckCircle}
              variant="success"
              loading={isLoading}
            >
              <StaffAppointmentStatusChart 
                metrics={metrics?.appointments}
              />
            </ModernSectionCard>
          </div>

          {/* Upcoming Appointments */}
          <UpcomingAppointmentsSection 
            appointments={appointments?.upcoming || []}
            isLoading={isLoading}
          />
        </div>

        {/* Right Column - Quick Actions & Alerts */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <QuickActionsSection />

          {/* Critical Alerts */}
          <AlertsSection 
            alerts={alertsData?.alerts || []}
            isLoading={isLoadingAlerts}
          />

          {/* Performance Overview */}
          <ModernSectionCard
            title={t('DASHBOARD.PERFORMANCE_OVERVIEW')}
            description={t('DASHBOARD.YOUR_METRICS')}
            icon={Heart}
            variant="secondary"
            loading={isLoading}
          >
            <StaffPerformanceChart 
              metrics={metrics?.performance}
            />
          </ModernSectionCard>

          {/* Recent Patients */}
          <RecentPatientsSection 
            totalPatients={metrics?.patients?.total || 0}
            activePatients={metrics?.patients?.active || 0}
            newThisMonth={metrics?.patients?.newThisMonth || 0}
            isLoading={isLoading}
          />
        </div>
      </div>
    </div>
  );
};