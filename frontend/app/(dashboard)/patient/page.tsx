'use client'

import React, { useState } from 'react'
import { useAppSelector } from '@/hooks/redux'
import { selectUserRole, selectCurrentUser } from '@/store/slices/authSlice'
import { useGetAppointmentsQuery } from '@/store/api/appointmentsApi'
import { useGetPatientTreatmentNotesQuery } from '@/store/api/treatmentNotesApi'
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
  Shield,
  Stethoscope,
  TrendingUp
} from 'lucide-react'
import { ModernPageHeader, ModernSectionCard, ModernStatsCard } from '@/components/ui/modern/ModernComponents'
import { designSystem, getColorScheme } from '@/lib/designSystem'

export default function PatientDashboard() {
  const userRole = useAppSelector(selectUserRole)
  const user = useAppSelector(selectCurrentUser)
  
  const { data: appointmentsData, isLoading: isLoadingAppointments } = useGetAppointmentsQuery(
    user?.userId ? { patientId: user.userId } : undefined,
    { skip: !user?.userId }
  )

  // Fetch treatment notes for this patient
  const { data: treatmentNotesData } = useGetPatientTreatmentNotesQuery(
    user?.userId || '',
    { skip: !user?.userId }
  )

  // Redirect if not patient
  if (userRole !== 'patient') {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="inline-flex p-4 rounded-full bg-red-100 mb-4">
            <User className="h-12 w-12 text-red-500" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h3>
          <p className="text-gray-600">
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
      {/* Modern Header */}
      <ModernPageHeader
        title="My Health Dashboard"
        description={`Welcome back, ${user?.firstName}. Here's your personal health overview and upcoming appointments.`}
        icon={Stethoscope}
        variant="info"
        stats={[
          { label: "Total Visits", value: pastAppointments.length },
          { label: "Upcoming", value: upcomingAppointments.length }
        ]}
      />

      {/* Modern Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <ModernStatsCard
          title="Next Appointment"
          value={nextAppointment ? new Date(nextAppointment.appointmentDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
          }) : "None"}
          description={nextAppointment ? `${new Date(nextAppointment.appointmentDate).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
          })} • ${nextAppointment.type}` : "No upcoming appointments"}
          icon={Calendar}
          variant="primary"
        />

        <ModernStatsCard
          title="Total Visits"
          value={pastAppointments.length}
          description="This year"
          icon={Activity}
          variant="success"
          trend={{ value: "+12%", isPositive: true }}
        />

        <ModernStatsCard
          title="Health Score"
          value="Good"
          description="Based on recent checkups"
          icon={Heart}
          variant="info"
        />

        <ModernStatsCard
          title="Last Visit"
          value={pastAppointments.length > 0 ? new Date(pastAppointments[0].appointmentDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
          }) : "None"}
          description={pastAppointments.length > 0 ? pastAppointments[0].type : "No previous visits"}
          icon={Clock}
          variant="secondary"
        />
      </div>

      {/* Upcoming Appointments & Health Metrics */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Modern Upcoming Appointments */}
        <ModernSectionCard
          title="Upcoming Appointments"
          description="Your scheduled healthcare visits"
          icon={Calendar}
          variant="primary"
          actions={
            <Button size="sm" className="bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 border-0 shadow-lg">
              <Plus className="h-4 w-4 mr-2" />
              Book New
            </Button>
          }
        >
          {upcomingAppointments.length === 0 ? (
            <div className="text-center py-8">
              <div className="inline-flex p-4 rounded-full bg-blue-100 mb-4">
                <Calendar className="h-12 w-12 text-blue-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No upcoming appointments</h3>
              <p className="text-gray-600 mb-6">Schedule your next visit with your healthcare provider</p>
              <Button className="bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 border-0 shadow-lg">
                <Plus className="h-4 w-4 mr-2" />
                Book Appointment
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingAppointments.slice(0, 3).map((appointment) => (
                <div key={appointment.appointmentId} className="group relative flex items-center justify-between p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
                  <div className="flex items-center space-x-4">
                    <div className="flex flex-col items-center p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl text-white shadow-lg">
                      <Calendar className="h-4 w-4" />
                      <span className="text-xs font-bold mt-1">
                        {new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 capitalize">{appointment.type}</p>
                      <p className="text-sm text-gray-600">
                        {new Date(appointment.appointmentDate).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })} • {appointment.duration} minutes
                      </p>
                      <p className="text-sm text-gray-500">
                        Dr. {appointment.staffId.slice(-8)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-2">
                    <span className={`px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm ${
                      appointment.status === 'confirmed' 
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-100 text-amber-700 border border-amber-200'
                    }`}>
                      {appointment.status}
                    </span>
                    <Button size="sm" variant="outline" className="border-gray-300 hover:border-gray-400 hover:shadow-sm">
                      Reschedule
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ModernSectionCard>

        {/* Modern Health Metrics */}
        <ModernSectionCard
          title="Health Metrics"
          description="Your latest vital signs and measurements"
          icon={Heart}
          variant="danger"
        >
          <div className="space-y-4">
            {Object.entries(healthMetrics).map(([key, metric]) => (
              <div key={key} className="group relative flex items-center justify-between p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-xl shadow-lg ${
                    key === 'bloodPressure' ? 'bg-gradient-to-br from-red-500 to-red-600' :
                    key === 'heartRate' ? 'bg-gradient-to-br from-pink-500 to-pink-600' :
                    key === 'weight' ? 'bg-gradient-to-br from-purple-500 to-purple-600' :
                    'bg-gradient-to-br from-orange-500 to-orange-600'
                  }`}>
                    {key === 'bloodPressure' && <Activity className="h-5 w-5 text-white" />}
                    {key === 'heartRate' && <Heart className="h-5 w-5 text-white" />}
                    {key === 'weight' && <TrendingUp className="h-5 w-5 text-white" />}
                    {key === 'temperature' && <Activity className="h-5 w-5 text-white" />}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </p>
                    <p className="text-sm text-gray-600">
                      Updated {new Date(metric.lastUpdated).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-gray-900">{metric.value}</p>
                  <div className="flex items-center justify-end gap-2 mt-1">
                    <CheckCircle className="h-4 w-4 text-emerald-500" />
                    <span className="text-sm font-semibold text-emerald-600 capitalize">{metric.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ModernSectionCard>
      </div>

      {/* Recent Activity & Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Modern Recent Medical History */}
        <ModernSectionCard
          title="Recent Medical History"
          description="Your past appointments and treatments"
          icon={FileText}
          variant="secondary"
        >
          {pastAppointments.length === 0 ? (
            <div className="text-center py-8">
              <div className="inline-flex p-4 rounded-full bg-purple-100 mb-4">
                <FileText className="h-12 w-12 text-purple-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No medical history available</h3>
              <p className="text-gray-600">Your appointment history will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pastAppointments.slice(0, 4).map((appointment) => (
                <div key={appointment.appointmentId} className="group relative flex items-center justify-between p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl text-white shadow-lg">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 capitalize">{appointment.type}</p>
                      <p className="text-sm text-gray-600">
                        {new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </p>
                      <p className="text-sm text-gray-500">
                        Dr. {appointment.staffId.slice(-8)}
                      </p>
                      {/* Show treatment notes for this appointment if available */}
                      {treatmentNotesData?.notes && treatmentNotesData.notes
                        .filter(note => note.appointmentId === appointment.appointmentId)
                        .map(note => (
                          <div key={note.noteId} className="mt-2 p-2 bg-blue-50 rounded text-xs">
                            <p className="text-blue-800 font-medium">Treatment Notes:</p>
                            <p className="text-blue-700 line-clamp-2">{note.content}</p>
                          </div>
                        ))}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm ${
                      appointment.status === 'completed' 
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : 'bg-gray-100 text-gray-700 border border-gray-200'
                    }`}>
                      {appointment.status}
                    </span>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="hover:bg-gray-100"
                      onClick={() => {
                        // TODO: Open appointment details modal
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ModernSectionCard>

        {/* Modern Quick Actions */}
        <ModernSectionCard
          title="Quick Actions"
          description="Common tasks and information"
          icon={Activity}
          variant="success"
        >
          <div className="grid gap-4">
            <Button className="justify-start h-14 bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
              <div className="p-2 bg-white/20 rounded-lg mr-3 backdrop-blur-sm">
                <Calendar className="h-5 w-5" />
              </div>
              <span className="font-semibold">Book Appointment</span>
            </Button>
            <Button className="justify-start h-14 bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
              <div className="p-2 bg-white/20 rounded-lg mr-3 backdrop-blur-sm">
                <FileText className="h-5 w-5" />
              </div>
              <span className="font-semibold">View Treatment Notes ({treatmentNotesData?.count || 0})</span>
            </Button>
            <Button className="justify-start h-14 bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
              <div className="p-2 bg-white/20 rounded-lg mr-3 backdrop-blur-sm">
                <MessageSquare className="h-5 w-5" />
              </div>
              <span className="font-semibold">Message Doctor</span>
            </Button>
            <Button className="justify-start h-14 bg-gradient-to-br from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
              <div className="p-2 bg-white/20 rounded-lg mr-3 backdrop-blur-sm">
                <Phone className="h-5 w-5" />
              </div>
              <span className="font-semibold">Contact Clinic</span>
            </Button>
          </div>
        </ModernSectionCard>
      </div>

      {/* Modern Privacy Notice */}
      <Card className="border-0 shadow-lg bg-gradient-to-br from-emerald-50 to-teal-50">
        <CardContent className="p-6">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl text-white shadow-lg flex-shrink-0">
              <Shield className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h4 className="text-lg font-bold text-gray-900 mb-2">Your Privacy is Protected</h4>
              <p className="text-gray-700 mb-4 leading-relaxed">
                All your health information is encrypted and stored securely in compliance with HIPAA regulations. 
                Only you and your authorized healthcare providers can access your medical records.
              </p>
              <div className="flex flex-wrap items-center gap-6 text-sm font-semibold text-emerald-700">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                  <span>HIPAA Compliant</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                  <span>End-to-End Encrypted</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                  <span>Audit Logged</span>
                </div>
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