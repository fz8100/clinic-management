'use client'

import React from 'react'
import { useAppSelector } from '@/hooks/redux'
import { selectUserRole, selectCurrentUser } from '@/store/slices/authSlice'
import { useGetUsersQuery } from '@/store/api/usersApi'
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
  Database
} from 'lucide-react'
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
  const userRole = useAppSelector(selectUserRole)
  const user = useAppSelector(selectCurrentUser)
  const { data: usersData, isLoading: isLoadingUsers } = useGetUsersQuery()

  // Redirect if not super admin
  if (userRole !== 'super_admin') {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Shield className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">Access Denied</h3>
          <p className="mt-1 text-sm text-muted-foreground">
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
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">System Overview</h1>
        <p className="text-muted-foreground">
          Welcome back, {user?.firstName}. Here's what's happening across all clinics.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clinics</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">16</div>
            <p className="text-xs text-muted-foreground">
              +2 from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              {activeUsers} active, {pendingUsers} pending
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Daily Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">184</div>
            <p className="text-xs text-muted-foreground">
              +12% from yesterday
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success-600">99.8%</div>
            <p className="text-xs text-muted-foreground">
              All systems operational
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* System Activity Chart */}
        <Card>
          <CardHeader>
            <CardTitle>System Activity</CardTitle>
            <CardDescription>
              Daily active users and appointments over the last week
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="w-full h-[350px] flex items-center justify-center bg-muted/30 rounded-md">
              <div className="text-center">
                <TrendingUp className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">System Activity Chart</p>
                <p className="text-sm text-muted-foreground">Weekly user and appointment trends</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Clinic Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Clinic Status Distribution</CardTitle>
            <CardDescription>
              Overview of clinic statuses across the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="w-full h-[350px] flex items-center justify-center bg-muted/30 rounded-md">
              <div className="text-center">
                <Building2 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Clinic Distribution Chart</p>
                <div className="mt-4 space-y-2">
                  {clinicDistributionData.map((item, index) => (
                    <div key={index} className="flex items-center justify-between px-4">
                      <div className="flex items-center space-x-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-sm">{item.name}</span>
                      </div>
                      <span className="text-sm font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Alerts & Recent Activity */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* System Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning-600" />
              System Alerts
            </CardTitle>
            <CardDescription>
              Important notifications requiring attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-3 p-3 bg-warning-50 border border-warning-200 rounded-md">
                <AlertTriangle className="h-4 w-4 text-warning-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-warning-800">
                    Database backup overdue
                  </p>
                  <p className="text-xs text-warning-600">
                    Last backup was 25 hours ago
                  </p>
                </div>
                <Button size="sm" variant="outline">
                  Resolve
                </Button>
              </div>

              <div className="flex items-start space-x-3 p-3 bg-medical-50 border border-medical-200 rounded-md">
                <AlertTriangle className="h-4 w-4 text-medical-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-medical-800">
                    3 clinics pending approval
                  </p>
                  <p className="text-xs text-medical-600">
                    Review new clinic registrations
                  </p>
                </div>
                <Button size="sm" variant="outline">
                  Review
                </Button>
              </div>

              <div className="flex items-start space-x-3 p-3 bg-success-50 border border-success-200 rounded-md">
                <Shield className="h-4 w-4 text-success-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-success-800">
                    HIPAA audit completed
                  </p>
                  <p className="text-xs text-success-600">
                    No violations found
                  </p>
                </div>
                <Button size="sm" variant="outline">
                  View Report
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Latest system events and user actions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                {
                  icon: UserCheck,
                  action: 'New clinic admin registered',
                  details: 'Dr. Sarah Johnson - Downtown Medical',
                  time: '2 minutes ago',
                  color: 'text-success-600'
                },
                {
                  icon: Database,
                  action: 'System backup completed',
                  details: 'All data successfully backed up',
                  time: '1 hour ago',
                  color: 'text-medical-600'
                },
                {
                  icon: Shield,
                  action: 'Security scan completed',
                  details: 'No vulnerabilities detected',
                  time: '3 hours ago',
                  color: 'text-success-600'
                },
                {
                  icon: TrendingUp,
                  action: 'Performance metrics updated',
                  details: 'System operating at 99.8% uptime',
                  time: '6 hours ago',
                  color: 'text-medical-600'
                }
              ].map((activity, index) => (
                <div key={index} className="flex items-start space-x-3">
                  <div className={`p-1 rounded-full bg-muted ${activity.color}`}>
                    <activity.icon className="h-3 w-3" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium">{activity.action}</p>
                    <p className="text-xs text-muted-foreground">{activity.details}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common administrative tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Button className="h-24 flex flex-col gap-2">
              <Building2 className="h-6 w-6" />
              <span>Manage Clinics</span>
            </Button>
            <Button variant="outline" className="h-24 flex flex-col gap-2">
              <Users className="h-6 w-6" />
              <span>User Management</span>
            </Button>
            <Button variant="outline" className="h-24 flex flex-col gap-2">
              <Shield className="h-6 w-6" />
              <span>Security Settings</span>
            </Button>
            <Button variant="outline" className="h-24 flex flex-col gap-2">
              <Activity className="h-6 w-6" />
              <span>System Reports</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}