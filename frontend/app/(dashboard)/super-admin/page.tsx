'use client'

import React from 'react'
import { useAppSelector } from '@/hooks/redux'
import { selectUserRole, selectCurrentUser } from '@/store/slices/authSlice'
import { useGetUsersQuery } from '@/store/api/usersApi'
import { useTranslation } from '@/hooks/useTranslation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Building2,
  Users,
  Shield,
  Activity,
  TrendingUp,
  AlertTriangle,
  Calendar,
  DollarSign,
  UserCheck,
  Database,
  Settings,
  BarChart3
} from 'lucide-react'
import { ModernPageHeader, ModernSectionCard, ModernStatsCard } from '@/components/ui/modern/ModernComponents'
import { designSystem, getColorScheme } from '@/lib/designSystem'
// Note: Charts are rendered client-side only due to Next.js SSR compatibility

// Mock data for charts - in production this would come from APIs
const systemActivityData = [
  { name: 'Mon', users: 45, appointments: 23 },
  { name: 'Tue', users: 52, appointments: 31 },
  { name: 'Wed', users: 48, appointments: 28 },
  { name: 'Thu', users: 61, appointments: 35 },
  { name: 'Fri', users: 55, appointments: 32 },
  { name: 'Sat', users: 28, appointments: 15 },
  { name: 'Sun', users: 22, appointments: 12 }
]

const clinicDistributionData = [
  { name: 'Active', value: 12, color: '#22c55e' },
  { name: 'Pending', value: 3, color: '#f59e0b' },
  { name: 'Inactive', value: 1, color: '#ef4444' }
]

export default function SuperAdminDashboard() {
  const { t } = useTranslation()
  const userRole = useAppSelector(selectUserRole)
  const user = useAppSelector(selectCurrentUser)
  const { data: usersData, isLoading: isLoadingUsers } = useGetUsersQuery()

  // Redirect if not super admin
  if (userRole !== 'super_admin') {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="inline-flex p-4 rounded-full bg-red-100 mb-4">
            <Shield className="h-12 w-12 text-red-500" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h3>
          <p className="text-gray-600">
            You don't have permission to access this page.
          </p>
        </div>
      </div>
    )
  }

  const totalUsers = usersData?.count || 0
  const pendingUsers = usersData?.users?.filter(u => u.status === 'pending').length || 0
  const activeUsers = usersData?.users?.filter(u => u.status === 'active').length || 0

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title={t('SUPER_ADMIN.SYSTEM_OVERVIEW')}
        description={t('SUPER_ADMIN.WELCOME_MESSAGE', { firstName: user?.firstName || '' })}
        icon={Shield}
        variant="danger"
        stats={[
          { label: t('SUPER_ADMIN.TOTAL_CLINICS'), value: "16" },
          { label: t('SUPER_ADMIN.SYSTEM_HEALTH'), value: "99.8%" }
        ]}
      />

      {/* Modern Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <ModernStatsCard
          title={t('SUPER_ADMIN.TOTAL_CLINICS')}
          value="16"
          description={t('SUPER_ADMIN.CLINICS_GROWTH')}
          icon={Building2}
          variant="primary"
          trend={{ value: "+14%", isPositive: true }}
        />

        <ModernStatsCard
          title={t('SUPER_ADMIN.TOTAL_USERS')}
          value={totalUsers}
          description={t('SUPER_ADMIN.USERS_STATUS', { active: activeUsers, pending: pendingUsers })}
          icon={Users}
          variant="success"
          trend={{ value: pendingUsers > 0 ? t('SUPER_ADMIN.PENDING_USERS', { count: pendingUsers }) : t('SUPER_ADMIN.ALL_APPROVED'), isPositive: pendingUsers === 0 }}
        />

        <ModernStatsCard
          title={t('SUPER_ADMIN.DAILY_APPOINTMENTS')}
          value="184"
          description={t('SUPER_ADMIN.APPOINTMENTS_TREND')}
          icon={Calendar}
          variant="info"
          trend={{ value: "+12%", isPositive: true }}
        />

        <ModernStatsCard
          title={t('SUPER_ADMIN.SYSTEM_HEALTH')}
          value="99.8%"
          description={t('SUPER_ADMIN.SYSTEMS_OPERATIONAL')}
          icon={Activity}
          variant="success"
        />
      </div>

      {/* Modern Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Modern System Activity Chart */}
        <ModernSectionCard
          title="System Activity"
          description="Daily active users and appointments over the last week"
          icon={TrendingUp}
          variant="primary"
        >
          <div className="w-full h-[350px] flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border border-blue-200/50">
            <div className="text-center">
              <div className="inline-flex p-4 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 mb-4 shadow-lg">
                <TrendingUp className="h-16 w-16 text-white" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">System Activity Chart</h3>
              <p className="text-gray-600">Weekly user and appointment trends visualization</p>
              <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-white/70 rounded-lg">
                  <div className="font-semibold text-blue-600">Peak Activity</div>
                  <div className="text-gray-700">Thursday: 61 users</div>
                </div>
                <div className="p-3 bg-white/70 rounded-lg">
                  <div className="font-semibold text-purple-600">Total Week</div>
                  <div className="text-gray-700">311 users, 176 appointments</div>
                </div>
              </div>
            </div>
          </div>
        </ModernSectionCard>

        {/* Modern Clinic Status Distribution */}
        <ModernSectionCard
          title="Clinic Status Distribution"
          description="Overview of clinic statuses across the system"
          icon={Building2}
          variant="success"
        >
          <div className="w-full h-[350px] flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-200/50">
            <div className="text-center w-full">
              <div className="inline-flex p-4 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 mb-6 shadow-lg">
                <Building2 className="h-16 w-16 text-white" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-6">Clinic Distribution</h3>
              <div className="space-y-4 max-w-sm mx-auto">
                {clinicDistributionData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-4 bg-white/70 rounded-xl border border-gray-200/50">
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-4 h-4 rounded-full shadow-sm" 
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-semibold text-gray-800">{item.name}</span>
                    </div>
                    <div className="text-lg font-bold text-gray-900">{item.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ModernSectionCard>
      </div>

      {/* System Alerts & Recent Activity */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Modern System Alerts */}
        <ModernSectionCard
          title="System Alerts"
          description="Important notifications requiring attention"
          icon={AlertTriangle}
          variant="warning"
        >
          <div className="space-y-4">
            <div className="group relative flex items-start space-x-4 p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
              <div className="p-2 bg-gradient-to-br from-amber-500 to-orange-500 rounded-lg shadow-lg flex-shrink-0">
                <AlertTriangle className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">
                  Database backup overdue
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Last backup was 25 hours ago
                </p>
              </div>
              <Button size="sm" className="bg-gradient-to-br from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 border-0 shadow-lg text-white">
                Resolve
              </Button>
            </div>

            <div className="group relative flex items-start space-x-4 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg shadow-lg flex-shrink-0">
                <Building2 className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">
                  3 clinics pending approval
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Review new clinic registrations
                </p>
              </div>
              <Button size="sm" className="bg-gradient-to-br from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 border-0 shadow-lg text-white">
                Review
              </Button>
            </div>

            <div className="group relative flex items-start space-x-4 p-4 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
              <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg shadow-lg flex-shrink-0">
                <Shield className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">
                  HIPAA audit completed
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  No violations found
                </p>
              </div>
              <Button size="sm" className="bg-gradient-to-br from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 border-0 shadow-lg text-white">
                View Report
              </Button>
            </div>
          </div>
        </ModernSectionCard>

        {/* Modern Recent Activity */}
        <ModernSectionCard
          title="Recent Activity"
          description="Latest system events and user actions"
          icon={Activity}
          variant="secondary"
        >
          <div className="space-y-4">
            {[
              {
                icon: UserCheck,
                action: 'New clinic admin registered',
                details: 'Dr. Sarah Johnson - Downtown Medical',
                time: '2 minutes ago',
                gradient: 'bg-gradient-to-br from-emerald-500 to-teal-500'
              },
              {
                icon: Database,
                action: 'System backup completed',
                details: 'All data successfully backed up',
                time: '1 hour ago',
                gradient: 'bg-gradient-to-br from-blue-500 to-indigo-500'
              },
              {
                icon: Shield,
                action: 'Security scan completed',
                details: 'No vulnerabilities detected',
                time: '3 hours ago',
                gradient: 'bg-gradient-to-br from-emerald-500 to-emerald-600'
              },
              {
                icon: TrendingUp,
                action: 'Performance metrics updated',
                details: 'System operating at 99.8% uptime',
                time: '6 hours ago',
                gradient: 'bg-gradient-to-br from-purple-500 to-purple-600'
              }
            ].map((activity, index) => (
              <div key={index} className="group relative flex items-start space-x-4 p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
                <div className={`p-2 ${activity.gradient} rounded-lg shadow-lg flex-shrink-0`}>
                  <activity.icon className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1 space-y-1">
                  <p className="font-semibold text-gray-900">{activity.action}</p>
                  <p className="text-sm text-gray-600">{activity.details}</p>
                  <p className="text-xs text-gray-500">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </ModernSectionCard>
      </div>

      {/* Modern Quick Actions */}
      <ModernSectionCard
        title="Quick Actions"
        description="Common administrative tasks and system management"
        icon={Settings}
        variant="info"
      >
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Button className="h-24 flex flex-col gap-3 bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <Building2 className="h-6 w-6" />
            </div>
            <span className="font-semibold">Manage Clinics</span>
          </Button>
          <Button className="h-24 flex flex-col gap-3 bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <Users className="h-6 w-6" />
            </div>
            <span className="font-semibold">User Management</span>
          </Button>
          <Button className="h-24 flex flex-col gap-3 bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <Shield className="h-6 w-6" />
            </div>
            <span className="font-semibold">Security Settings</span>
          </Button>
          <Button className="h-24 flex flex-col gap-3 bg-gradient-to-br from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <BarChart3 className="h-6 w-6" />
            </div>
            <span className="font-semibold">System Reports</span>
          </Button>
        </div>
      </ModernSectionCard>
    </div>
  )
}