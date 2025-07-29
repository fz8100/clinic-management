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
  Heart,
  Activity,
  FileText,
  User,
  Phone,
  MessageSquare,
  AlertCircle,
  CheckCircle,
  Plus,
  Eye,
  Shield
} from 'lucide-react'

export default function PatientDashboard() {
  const userRole = useAppSelector(selectUserRole)
  const user = useAppSelector(selectCurrentUser)
  
  const { data: appointmentsData, isLoading: isLoadingAppointments } = useGetAppointmentsQuery(
    user?.userId ? { patientId: user.userId } : undefined,
    { skip: !user?.userId }
  )

  // Redirect if not patient
  if (userRole !== 'patient') {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <User className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">Access Denied</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don't have permission to access this page.
          </p>
        </div>
      </div>
    )
  }

  const upcomingAppointments = appointmentsData?.appointments?.filter(apt => 
    new Date(apt.appointmentDate) > new Date()
  ).sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime()) || []

  const pastAppointments = appointmentsData?.appointments?.filter(apt => 
    new Date(apt.appointmentDate) < new Date()
  ).sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime()) || []

  const nextAppointment = upcomingAppointments[0]

  // Mock health data - in production this would come from medical records
  const healthMetrics = {
    bloodPressure: { value: '120/80', status: 'normal', lastUpdated: '2024-01-15' },
    heartRate: { value: '72 bpm', status: 'normal', lastUpdated: '2024-01-15' },
    weight: { value: '165 lbs', status: 'normal', lastUpdated: '2024-01-10' },
    temperature: { value: '98.6°F', status: 'normal', lastUpdated: '2024-01-15' }
  }

  return (
    <div className="flex-1 h-screen overflow-hidden">
      <div className="h-full overflow-y-auto custom-scrollbar">
        <div className="space-y-6 p-6 pb-20">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">My Health Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {user?.firstName}. Here's your health overview.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Appointment</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {nextAppointment ? (
              <>
                <div className="text-2xl font-bold">
                  {new Date(nextAppointment.appointmentDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {new Date(nextAppointment.appointmentDate).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })} • {nextAppointment.type}
                </p>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold">None</div>
                <p className="text-xs text-muted-foreground">No upcoming appointments</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Visits</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pastAppointments.length}</div>
            <p className="text-xs text-muted-foreground">
              This year
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Health Score</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success-600">Good</div>
            <p className="text-xs text-muted-foreground">
              Based on recent checkups
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Visit</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {pastAppointments.length > 0 ? (
              <>
                <div className="text-2xl font-bold">
                  {new Date(pastAppointments[0].appointmentDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {pastAppointments[0].type}
                </p>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold">None</div>
                <p className="text-xs text-muted-foreground">No previous visits</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Appointments & Health Metrics */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Upcoming Appointments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming Appointments</CardTitle>
              <CardDescription>
                Your scheduled healthcare visits
              </CardDescription>
            </div>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Book New
            </Button>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-medium">No upcoming appointments</h3>
                <p className="text-muted-foreground mb-4">Schedule your next visit</p>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Book Appointment
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.slice(0, 3).map((appointment) => (
                  <div key={appointment.appointmentId} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border">
                    <div className="flex items-center space-x-4">
                      <div className="flex flex-col items-center">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs font-medium mt-1">
                          {new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium capitalize">{appointment.type}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(appointment.appointmentDate).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })} • {appointment.duration} minutes
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Dr. {appointment.staffId.slice(-8)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        appointment.status === 'confirmed' 
                          ? 'bg-success-100 text-success-700'
                          : 'bg-warning-100 text-warning-700'
                      }`}>
                        {appointment.status}
                      </span>
                      <Button size="sm" variant="outline">
                        Reschedule
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Health Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-error-500" />
              Health Metrics
            </CardTitle>
            <CardDescription>
              Your latest vital signs and measurements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(healthMetrics).map(([key, metric]) => (
                <div key={key} className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                  <div className="flex items-center space-x-3">
                    {key === 'bloodPressure' && <Activity className="h-4 w-4 text-error-500" />}
                    {key === 'heartRate' && <Heart className="h-4 w-4 text-error-500" />}
                    {key === 'weight' && <Activity className="h-4 w-4 text-medical-500" />}
                    {key === 'temperature' && <Activity className="h-4 w-4 text-warning-500" />}
                    <div>
                      <p className="text-sm font-medium capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Updated {new Date(metric.lastUpdated).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{metric.value}</p>
                    <div className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3 text-success-500" />
                      <span className="text-xs text-success-600 capitalize">{metric.status}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity & Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Medical History */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Medical History</CardTitle>
            <CardDescription>
              Your past appointments and treatments
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pastAppointments.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">No medical history available</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pastAppointments.slice(0, 4).map((appointment) => (
                  <div key={appointment.appointmentId} className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                    <div>
                      <p className="text-sm font-medium capitalize">{appointment.type}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Dr. {appointment.staffId.slice(-8)}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        appointment.status === 'completed' 
                          ? 'bg-success-100 text-success-700'
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {appointment.status}
                      </span>
                      <Button size="sm" variant="ghost">
                        <Eye className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common tasks and information
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <Button className="justify-start h-12" variant="outline">
                <Calendar className="mr-3 h-4 w-4" />
                Book Appointment
              </Button>
              <Button className="justify-start h-12" variant="outline">
                <FileText className="mr-3 h-4 w-4" />
                View Medical Records
              </Button>
              <Button className="justify-start h-12" variant="outline">
                <MessageSquare className="mr-3 h-4 w-4" />
                Message Doctor
              </Button>
              <Button className="justify-start h-12" variant="outline">
                <Phone className="mr-3 h-4 w-4" />
                Contact Clinic
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Privacy Notice */}
      <Card className="border-medical-200 bg-medical-50">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <Shield className="h-5 w-5 text-medical-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-medium text-medical-800">Your Privacy is Protected</h4>
              <p className="text-sm text-medical-700 mt-1">
                All your health information is encrypted and stored securely in compliance with HIPAA regulations. 
                Only you and your authorized healthcare providers can access your medical records.
              </p>
              <div className="flex items-center gap-4 mt-3 text-xs text-medical-600">
                <span>✓ HIPAA Compliant</span>
                <span>✓ End-to-End Encrypted</span>
                <span>✓ Audit Logged</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
        </div>
      </div>
    </div>
  )
}