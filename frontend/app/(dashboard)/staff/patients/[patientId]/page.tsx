"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { usePatientProfile } from "@/hooks/usePatientProfile";
import PatientProfileLayout from "@/components/patient/PatientProfileLayout";
import {
  getNavigationItems,
  getSectionDescriptions,
  getBackPath,
  getEditPath
} from "@/config/patientProfileConfig";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ModernSectionCard,
  ModernStatsCard,
  ModernLoadingState,
  ModernEmptyState,
} from "@/components/ui/modern/ModernComponents";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  FileText,
  Heart,
  Activity,
  AlertTriangle,
  AlertCircle,
  Eye,
} from "lucide-react";

export default function StaffPatientDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const patientId = params.patientId as string;
  
  const {
    activeSection,
    setActiveSection,
    user,
    userRole,
    patient,
    appointmentsData,
    notesData,
    soapNotesData,
    isLoadingPatient,
    isLoadingAppointments,
    isLoadingNotes,
    isLoadingSOAP,
    hasAccess,
    calculateAge
  } = usePatientProfile({ patientId, initialSection: "overview" });

  const getAppointmentStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'scheduled': return 'bg-blue-100 text-blue-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const renderContent = () => {
    if (!patient) {
      return (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Patient information not available</p>
        </div>
      );
    }

    try {
      switch (activeSection) {
        case "overview":
          return <PatientOverview patient={patient} appointments={appointmentsData?.appointments || []} />;
        case "appointments":
          return <AppointmentsSection patient={patient} appointments={appointmentsData?.appointments || []} />;
        case "notes":
          return <TreatmentNotesSection patient={patient} notes={notesData?.notes || []} />;
        case "soap":
          return <SOAPNotesSection 
            patient={patient} 
            soapNotes={soapNotesData?.soapNotes || []} 
            isLoading={isLoadingSOAP || false} 
          />;
        default:
          return <PatientOverview patient={patient} appointments={appointmentsData?.appointments || []} />;
      }
    } catch (error) {
      console.error('Error rendering content:', error);
      return (
        <div className="text-center py-8">
          <p className="text-red-600">Error loading section content</p>
        </div>
      );
    }
  };

  if (isLoadingPatient) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <div className="flex justify-center py-12">
          <ModernLoadingState title="Loading patient details..." />
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <ModernEmptyState
          title="Patient Not Found"
          description="The patient you're looking for doesn't exist or you don't have permission to view it."
          icon={User}
          action={
            <Button onClick={() => router.push("/staff/patients")}>
              Back to Patients
            </Button>
          }
        />
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <ModernEmptyState
          title="Access Denied"
          description="You can only view patients you have appointments with."
          icon={AlertTriangle}
          variant="warning"
          action={
            <Button onClick={() => router.push("/staff/patients")}>
              Back to Patients
            </Button>
          }
        />
      </div>
    );
  }

  const navigationItems = getNavigationItems(userRole);
  const sectionDescriptions = getSectionDescriptions(userRole);
  const backPath = getBackPath(userRole);
  const editPath = getEditPath(userRole, patientId);

  // Add counts to navigation items
  const navigationItemsWithCounts = navigationItems.map(item => ({
    ...item,
    count: item.id === 'soap' ? soapNotesData?.count : undefined
  }));

  if (isLoadingPatient) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <div className="flex justify-center py-12">
          <ModernLoadingState title="Loading patient details..." />
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <ModernEmptyState
          title="Patient Not Found"
          description="The patient you're looking for doesn't exist or you don't have permission to view it."
          icon={User}
          action={
            <Button onClick={() => router.push("/staff/patients")}>
              Back to Patients
            </Button>
          }
        />
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <ModernEmptyState
          title="Access Denied"
          description="You can only view patients you have appointments with."
          icon={AlertTriangle}
          variant="warning"
          action={
            <Button onClick={() => router.push("/staff/patients")}>
              Back to Patients
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <PatientProfileLayout
        patient={patient}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        navigationItems={navigationItemsWithCounts}
        userRole={userRole as 'clinic_admin' | 'super_admin' | 'staff'}
        backPath={backPath}
        editPath={editPath}
        sectionDescriptions={sectionDescriptions}
      >
        <ErrorBoundary>
          {renderContent()}
        </ErrorBoundary>
      </PatientProfileLayout>
    </ErrorBoundary>
  );
}

// Patient Overview Section Component
function PatientOverview({ patient, appointments }: { patient: any; appointments: any[] }) {
  const calculateAge = (dateOfBirth: string) => {
    if (!dateOfBirth) return "Unknown";
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const nextAppointment = appointments
    .filter(apt => new Date(apt.appointmentDate) > new Date() && apt.status !== "cancelled")
    .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())[0];

  const lastAppointment = appointments
    .filter(apt => new Date(apt.appointmentDate) <= new Date() && apt.status === "completed")
    .sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())[0];

  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <ModernSectionCard
        title="Patient Information"
        description="Basic patient details and contact information"
        icon={User}
        variant="primary"
      >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Full Name</label>
                <p className="text-sm font-medium">{patient?.firstName} {patient?.lastName}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground">Date of Birth</label>
                <p className="text-sm">
                  {patient?.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : "Not provided"} 
                  ({calculateAge(patient?.dateOfBirth)} years old)
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground">Gender</label>
                <p className="text-sm capitalize">{patient?.gender || "Not specified"}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground">Blood Type</label>
                <Badge variant="outline" className="font-mono">
                  {patient?.bloodType || "Unknown"}
                </Badge>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Email</label>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{patient?.email}</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground">Phone Number</label>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{patient?.phoneNumber}</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground">Address</label>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <span className="text-sm">{patient?.address || "Not provided"}</span>
                </div>
              </div>
            </div>
          </div>
      </ModernSectionCard>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ModernStatsCard
          title="Total Visits"
          value={appointments.length.toString()}
          icon={Calendar}
          trend={null}
          className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200"
        />
        
        <ModernStatsCard
          title="Completed Visits"
          value={appointments.filter(apt => apt.status === "completed").length.toString()}
          icon={Activity}
          trend={null}
          className="bg-gradient-to-br from-green-50 to-green-100 border-green-200"
        />
        
        <ModernStatsCard
          title="Upcoming Visits"
          value={appointments.filter(apt => new Date(apt.appointmentDate) > new Date() && apt.status !== "cancelled").length.toString()}
          icon={Clock}
          trend={null}
          className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200"
        />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Next Appointment */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Next Appointment
            </CardTitle>
          </CardHeader>
          <CardContent>
            {nextAppointment ? (
              <div className="space-y-2">
                <p className="font-medium">{nextAppointment.type}</p>
                <p className="text-sm text-muted-foreground">
                  {new Date(nextAppointment.appointmentDate).toLocaleDateString()} at{' '}
                  {new Date(nextAppointment.appointmentDate).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
                <Badge variant="outline" className="bg-blue-50 text-blue-700">
                  {nextAppointment.status}
                </Badge>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No upcoming appointments</p>
            )}
          </CardContent>
        </Card>

        {/* Last Visit */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Last Visit
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lastAppointment ? (
              <div className="space-y-2">
                <p className="font-medium">{lastAppointment.type}</p>
                <p className="text-sm text-muted-foreground">
                  {new Date(lastAppointment.appointmentDate).toLocaleDateString()}
                </p>
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  {lastAppointment.status}
                </Badge>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No completed visits yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Medical Information */}
      <ModernSectionCard
        title="Medical Information"
        description="Medical history, allergies, and clinical notes"
        icon={Heart}
        variant="info"
      >
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Medical History</label>
              <div className="mt-2 p-4 bg-muted/50 rounded-lg">
                <p className="text-sm whitespace-pre-wrap">
                  {patient?.medicalHistory || "No medical history recorded"}
                </p>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Known Allergies</label>
              <div className="mt-2 p-4 bg-muted/50 rounded-lg">
                <p className="text-sm whitespace-pre-wrap">
                  {patient?.allergies || "No known allergies"}
                </p>
              </div>
            </div>
          </div>
      </ModernSectionCard>
    </div>
  );
}

// Appointments Section Component
function AppointmentsSection({ patient, appointments }: { patient: any; appointments: any[] }) {
  const [filter, setFilter] = useState('all');

  const filteredAppointments = appointments.filter(apt => {
    const aptDate = new Date(apt.appointmentDate);
    const today = new Date();
    
    if (filter === 'past') return aptDate < today;
    if (filter === 'future') return aptDate >= today;
    return true;
  }).sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime());

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'scheduled': return 'bg-blue-100 text-blue-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <ModernSectionCard
      title="Appointment History"
      description={`All appointments with ${patient?.firstName} ${patient?.lastName}`}
      icon={Calendar}
      variant="secondary"
      headerActions={
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-3 py-2 border rounded-md text-sm bg-white"
        >
          <option value="all">All Appointments</option>
          <option value="past">Past</option>
          <option value="future">Upcoming</option>
        </select>
      }
    >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAppointments.length > 0 ? (
                filteredAppointments.map((appointment, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <div>
                        <p className="font-medium">
                          {new Date(appointment.appointmentDate).toLocaleDateString()}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(appointment.appointmentDate).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium capitalize">{appointment.type}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{appointment.duration} minutes</p>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(appointment.status)}>
                        {appointment.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-muted-foreground max-w-md truncate">
                        {appointment.notes || "No notes"}
                      </p>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <Calendar className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-muted-foreground">No appointments found</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
    </ModernSectionCard>
  );
}

// Treatment Notes Section Component
function TreatmentNotesSection({ patient, notes }: { patient: any; notes: any[] }) {
  const [openAccordions, setOpenAccordions] = useState<string[]>(notes.length > 0 ? [notes[0]?.noteId] : []);

  const toggleAccordion = (noteId: string) => {
    setOpenAccordions(prev =>
      prev.includes(noteId)
        ? prev.filter(id => id !== noteId)
        : [...prev, noteId]
    );
  };

  return (
    <ModernSectionCard
      title="Treatment Notes"
      description={`Clinical notes and treatment history for ${patient?.firstName} ${patient?.lastName} - visible to patient in their dashboard`}
      icon={FileText}
      variant="info"
    >
      <div className="space-y-4">
        {notes.length > 0 ? (
          <div className="space-y-3">
            {notes
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map((note, index) => {
                const isOpen = openAccordions.includes(note.noteId);
                const appointmentDate = new Date(note.date).toLocaleDateString('en-US', {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                });

                return (
                  <div key={note.noteId} className="border rounded-lg overflow-hidden">
                    <button
                      onClick={() => toggleAccordion(note.noteId)}
                      className="w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-blue-600" />
                          <span className="font-medium text-gray-900">{appointmentDate}</span>
                        </div>
                        <Badge variant="outline" className="text-xs capitalize">
                          {note.category.replace('-', ' ')}
                        </Badge>
                        <span className="text-sm text-gray-600">by {note.createdByName}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {index === 0 && (
                          <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs">
                            Latest
                          </Badge>
                        )}
                        <div className={`transform transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                          <svg className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </button>
                    
                    {isOpen && (
                      <div className="p-4 bg-white border-t">
                        <div className="space-y-3">
                          <div className="text-sm text-gray-600">
                            <p><strong>Date:</strong> {appointmentDate}</p>
                            <p><strong>Category:</strong> {note.category.replace('-', ' ')}</p>
                            <p><strong>Doctor:</strong> {note.createdByName}</p>
                          </div>
                          <div className="border-t pt-3">
                            <h4 className="font-medium text-gray-900 mb-2">Treatment Notes</h4>
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">{note.content}</p>
                            </div>
                          </div>
                          <div className="text-xs text-gray-500 border-t pt-2">
                            Created: {new Date(note.createdAt).toLocaleString()}
                            {note.updatedAt !== note.createdAt && (
                              <span className="ml-4">Updated: {new Date(note.updatedAt).toLocaleString()}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-2" />
            <p>No treatment notes available</p>
            <p className="text-xs mt-1">Treatment notes from appointments will appear here</p>
          </div>
        )}
      </div>
    </ModernSectionCard>
  );
}

// SOAP Notes Section Component
function SOAPNotesSection({ patient, soapNotes, isLoading }: { patient: any; soapNotes: any[]; isLoading: boolean }) {
  const [openAccordions, setOpenAccordions] = useState<string[]>(soapNotes.length > 0 ? [soapNotes[0]?.noteId] : []);

  const toggleAccordion = (noteId: string) => {
    setOpenAccordions(prev =>
      prev.includes(noteId)
        ? prev.filter(id => id !== noteId)
        : [...prev, noteId]
    );
  };

  if (isLoading) {
    return (
      <ModernSectionCard
        title="SOAP Notes"
        description="Professional medical documentation - confidential and only visible to authorized medical staff"
        icon={Activity}
        variant="secondary"
      >
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </ModernSectionCard>
    );
  }

  return (
    <ModernSectionCard
      title="SOAP Notes"
      description={`Professional medical documentation for ${patient?.firstName} ${patient?.lastName} - confidential and only visible to authorized medical staff`}
      icon={Activity}
      variant="secondary"
    >
      <div className="space-y-4">
        {soapNotes.length > 0 ? (
          <div className="space-y-3">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
              <div className="flex items-center space-x-2 text-amber-700">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Confidential Medical Information</span>
              </div>
              <p className="text-xs text-amber-600 mt-1">
                This information is protected by patient-doctor confidentiality and should not be shared with unauthorized personnel.
              </p>
            </div>
            
            {soapNotes
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map((note, index) => {
                const isOpen = openAccordions.includes(note.noteId);
                const appointmentDate = new Date(note.createdAt).toLocaleDateString('en-US', {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                });

                return (
                  <div key={note.noteId} className="border rounded-lg overflow-hidden bg-white shadow-sm">
                    <button
                      onClick={() => toggleAccordion(note.noteId)}
                      className="w-full px-4 py-3 bg-blue-50 hover:bg-blue-100 transition-colors text-left flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center space-x-2">
                          <Activity className="h-4 w-4 text-blue-600" />
                          <span className="font-medium text-gray-900">{note.templateName || 'SOAP Note'}</span>
                        </div>
                        <Badge variant="outline" className="text-xs bg-white">
                          {appointmentDate}
                        </Badge>
                        <span className="text-sm text-gray-600">by {note.createdByName}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {index === 0 && (
                          <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs">
                            Latest
                          </Badge>
                        )}
                        {note.finalized && (
                          <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs">
                            Finalized
                          </Badge>
                        )}
                        <div className={`transform transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                          <svg className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </button>
                    
                    {isOpen && (
                      <div className="p-6 bg-white border-t">
                        <div className="space-y-6">
                          <div className="flex justify-between text-sm text-gray-600 border-b pb-3">
                            <div>
                              <p><strong>Template:</strong> {note.templateName || 'Standard SOAP'}</p>
                              <p><strong>Date:</strong> {appointmentDate}</p>
                              <p><strong>Provider:</strong> {note.createdByName}</p>
                            </div>
                            <div>
                              <p><strong>Status:</strong> {note.finalized ? 'Finalized' : 'Draft'}</p>
                              {note.appointmentId && <p><strong>Appointment ID:</strong> ...{note.appointmentId.slice(-8)}</p>}
                            </div>
                          </div>
                          
                          {note.soapData && (
                            <div className="space-y-4">
                              {note.soapData.subjective && (
                                <div className="bg-red-50 rounded-lg p-4">
                                  <h4 className="font-semibold text-red-800 mb-2">Subjective</h4>
                                  <div className="space-y-2">
                                    {Object.values(note.soapData.subjective.responses || {}).map((response: any, idx) => (
                                      response.value && (
                                        <p key={idx} className="text-red-700 text-sm">{response.value}</p>
                                      )
                                    ))}
                                  </div>
                                </div>
                              )}
                              
                              {note.soapData.objective && (
                                <div className="bg-blue-50 rounded-lg p-4">
                                  <h4 className="font-semibold text-blue-800 mb-2">Objective</h4>
                                  <div className="space-y-2">
                                    {Object.values(note.soapData.objective.responses || {}).map((response: any, idx) => (
                                      response.value && (
                                        <p key={idx} className="text-blue-700 text-sm">{response.value}</p>
                                      )
                                    ))}
                                  </div>
                                </div>
                              )}
                              
                              {note.soapData.assessment && (
                                <div className="bg-yellow-50 rounded-lg p-4">
                                  <h4 className="font-semibold text-yellow-800 mb-2">Assessment</h4>
                                  <div className="space-y-2">
                                    {Object.values(note.soapData.assessment.responses || {}).map((response: any, idx) => (
                                      response.value && (
                                        <p key={idx} className="text-yellow-700 text-sm">{response.value}</p>
                                      )
                                    ))}
                                  </div>
                                </div>
                              )}
                              
                              {note.soapData.plan && (
                                <div className="bg-green-50 rounded-lg p-4">
                                  <h4 className="font-semibold text-green-800 mb-2">Plan</h4>
                                  <div className="space-y-2">
                                    {Object.values(note.soapData.plan.responses || {}).map((response: any, idx) => (
                                      response.value && (
                                        <p key={idx} className="text-green-700 text-sm">{response.value}</p>
                                      )
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                          
                          <div className="text-xs text-gray-500 border-t pt-3">
                            <div className="flex justify-between">
                              <span>Created: {new Date(note.createdAt).toLocaleString()}</span>
                              {note.updatedAt !== note.createdAt && (
                                <span>Updated: {new Date(note.updatedAt).toLocaleString()}</span>
                              )}
                            </div>
                            {note.finalized && note.finalizedAt && (
                              <div className="mt-1">
                                Finalized: {new Date(note.finalizedAt).toLocaleString()} by {note.finalizedBy}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="h-8 w-8 mx-auto mb-2" />
            <p>No SOAP notes available</p>
            <p className="text-xs mt-1">Professional SOAP notes from appointments will appear here</p>
          </div>
        )}
      </div>
    </ModernSectionCard>
  );
}