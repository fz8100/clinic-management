'use client'

import React, { useState } from 'react'
import { useAppSelector } from '@/hooks/redux'
import { selectUserRole, selectCurrentUser } from '@/store/slices/authSlice'
import { useGetAppointmentsQuery } from '@/store/api/appointmentsApi'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  AlertCircle,
  Activity,
  UserCheck,
  FileText,
  MessageSquare
} from 'lucide-react'

export default function StaffDashboard() {
  const userRole = useAppSelector(selectUserRole)
  const user = useAppSelector(selectCurrentUser)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  
  const { data: appointmentsData, isLoading: isLoadingAppointments } = useGetAppointmentsQuery(
    user?.userId ? { staffId: user.userId } : undefined,
    { skip: !user?.userId }
  )

  // Redirect if not staff
  if (userRole !== 'staff') {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">Access Denied</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don't have permission to access this page.
          </p>
        </div>
      </div>
    )
  }

  const todayAppointments = appointmentsData?.appointments?.filter(apt => 
    new Date(apt.appointmentDate).toDateString() === new Date().toDateString()
  ) || []

  const upcomingAppointments = appointmentsData?.appointments?.filter(apt => 
    new Date(apt.appointmentDate) > new Date() &&
    new Date(apt.appointmentDate).toDateString() !== new Date().toDateString()
  ).slice(0, 5) || []

  const completedToday = todayAppointments.filter(apt => apt.status === 'completed').length
  const pendingToday = todayAppointments.filter(apt => apt.status === 'scheduled').length
  const totalPatients = appointmentsData?.appointments?.length || 0

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">My Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, Dr. {user?.lastName}. Here's your schedule for today.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayAppointments.length}</div>
            <p className="text-xs text-muted-foreground">
              {pendingToday} pending, {completedToday} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Patients This Week</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPatients}</div>
            <p className="text-xs text-muted-foreground">
              Across all appointments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">92%</div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Appointment</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {todayAppointments.length > 0 ? 
                new Date(todayAppointments[0].appointmentDate).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                }) : 
                'None'
              }
            </div>
            <p className="text-xs text-muted-foreground">
              {todayAppointments.length > 0 ? 'Today' : 'No appointments scheduled'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Schedule */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Today's Schedule
          </CardTitle>
          <CardDescription>
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {todayAppointments.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">No appointments today</h3>
              <p className="text-muted-foreground">Enjoy your day off!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {todayAppointments
                .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())
                .map((appointment) => (
                  <div key={appointment.appointmentId} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border">
                    <div className="flex items-center space-x-4">
                      <div className="flex flex-col items-center">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">
                          {new Date(appointment.appointmentDate).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">Patient ID: {appointment.patientId.slice(-8)}</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {appointment.type} • {appointment.duration} minutes
                        </p>
                        {appointment.notes && (
                          <p className="text-sm text-muted-foreground mt-1">{appointment.notes}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        appointment.status === 'completed' 
                          ? 'bg-success-100 text-success-700'
                          : appointment.status === 'in-progress'
                          ? 'bg-medical-100 text-medical-700'
                          : appointment.status === 'cancelled'
                          ? 'bg-error-100 text-error-700'
                          : 'bg-warning-100 text-warning-700'
                      }`}>
                        {appointment.status}
                      </span>
                      {appointment.status === 'scheduled' && (
                        <Button size="sm">
                          Start
                        </Button>
                      )}
                      {appointment.status === 'in-progress' && (
                        <Button size="sm" variant="success">
                          Complete
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              }
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upcoming Appointments & Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Upcoming Appointments */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Appointments</CardTitle>
            <CardDescription>
              Your schedule for the next few days
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">No upcoming appointments</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingAppointments.map((appointment) => (
                  <div key={appointment.appointmentId} className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                    <div>
                      <p className="text-sm font-medium">
                        {new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })} at {new Date(appointment.appointmentDate).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {appointment.type} • Patient ID: {appointment.patientId.slice(-8)}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      appointment.status === 'confirmed' 
                        ? 'bg-success-100 text-success-700'
                        : 'bg-warning-100 text-warning-700'
                    }`}>
                      {appointment.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions & Availability */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common tasks and settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <Button className="justify-start h-12" variant="outline">
                <Activity className="mr-3 h-4 w-4" />
                Update Availability
              </Button>
              <Button className="justify-start h-12" variant="outline">
                <FileText className="mr-3 h-4 w-4" />
                Patient Notes
              </Button>
              <Button className="justify-start h-12" variant="outline">
                <MessageSquare className="mr-3 h-4 w-4" />
                Send Message
              </Button>
              <Button className="justify-start h-12" variant="outline">
                <Calendar className="mr-3 h-4 w-4" />
                View Full Calendar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daily Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Summary</CardTitle>
          <CardDescription>
            Your performance and activity summary
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-success-100 rounded-full mb-2">
                <CheckCircle className="h-6 w-6 text-success-600" />
              </div>
              <div className="text-2xl font-bold">{completedToday}</div>
              <p className="text-sm text-muted-foreground">Completed Today</p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-warning-100 rounded-full mb-2">
                <AlertCircle className="h-6 w-6 text-warning-600" />
              </div>
              <div className="text-2xl font-bold">{pendingToday}</div>
              <p className="text-sm text-muted-foreground">Pending Today</p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-medical-100 rounded-full mb-2">
                <User className="h-6 w-6 text-medical-600" />
              </div>
              <div className="text-2xl font-bold">{totalPatients}</div>
              <p className="text-sm text-muted-foreground">Total Patients</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}