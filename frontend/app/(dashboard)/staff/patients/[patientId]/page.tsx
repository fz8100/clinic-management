"use client";

import React, { useState, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectCurrentUser, selectUserRole } from "@/store/slices/authSlice";
import { useGetPatientByIdQuery } from "@/store/api/patientsApi";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetTreatmentNotesQuery } from "@/store/api/treatmentNotesApi";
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
  ModernPageHeader,
  ModernSectionCard,
  ModernStatsCard,
  ModernLoadingState,
  ModernEmptyState,
} from "@/components/ui/modern/ModernComponents";
import ProfileAvatar from "@/components/ui/ProfileAvatar";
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
  ChevronLeft,
  AlertTriangle,
  Eye,
} from "lucide-react";

interface NavigationItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const navigationItems: NavigationItem[] = [
  { id: "overview", label: "Patient Overview", icon: <User className="h-4 w-4" /> },
  { id: "appointments", label: "Appointments", icon: <Calendar className="h-4 w-4" /> },
  { id: "notes", label: "Treatment Notes", icon: <FileText className="h-4 w-4" /> },
];

export default function StaffPatientDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const user = useAppSelector(selectCurrentUser);
  const userRole = useAppSelector(selectUserRole);
  
  const patientId = params.patientId as string;
  const [activeSection, setActiveSection] = useState("overview");

  // Data queries
  const { data: patientData, isLoading: isLoadingPatient } = useGetPatientByIdQuery(
    patientId,
    { skip: !patientId }
  );

  const { data: appointmentsData, isLoading: isLoadingAppointments } = useGetAppointmentsQuery(
    user?.userId ? { staffId: user.userId, patientId: patientId } : undefined,
    { skip: !user?.userId || !patientId }
  );

  const { data: notesData, isLoading: isLoadingNotes } = useGetTreatmentNotesQuery(
    { patientId: patientId },
    { skip: !patientId }
  );

  // Authorization check - only allow staff to view patients they have appointments with
  const hasAccess = useMemo(() => {
    if (userRole !== "staff") return false;
    if (!appointmentsData?.appointments) return false;
    return appointmentsData.appointments.length > 0;
  }, [userRole, appointmentsData]);

  const patient = patientData?.patient;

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

  const getAppointmentStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'scheduled': return 'bg-blue-100 text-blue-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const renderContent = () => {
    switch (activeSection) {
      case "overview":
        return <PatientOverview patient={patient} appointments={appointmentsData?.appointments || []} />;
      case "appointments":
        return <AppointmentsSection patient={patient} appointments={appointmentsData?.appointments || []} />;
      case "notes":
        return <TreatmentNotesSection patient={patient} notes={notesData?.notes || []} />;
      default:
        return <PatientOverview patient={patient} appointments={appointmentsData?.appointments || []} />;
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

  return (
    <div className="flex -m-4">
      {/* Left Sidebar Navigation - Fixed */}
      <div className="w-64 bg-background border-r sticky top-0 h-[calc(100vh-4rem)]">
        {/* Back Button */}
        <div className="p-4 border-b">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/staff/patients")}
            className="w-full justify-start"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Patients
          </Button>
        </div>

        {/* Patient Header */}
        <div className="p-6 border-b">
          <div className="flex items-center space-x-3">
            <ProfileAvatar
              user={{
                userId: patient.patientId,
                firstName: patient.firstName,
                lastName: patient.lastName,
                profileImage: patient.profileImage
              }}
              size="lg"
              fallbackClassName="bg-medical-500"
            />
            <div>
              <h3 className="font-semibold text-foreground">
                {patient.firstName} {patient.lastName}
              </h3>
              <p className="text-sm text-muted-foreground">
                {calculateAge(patient.dateOfBirth)} years old
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-4">
          <nav className="space-y-2">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center space-x-3 px-3 py-2 text-sm rounded-lg transition-colors ${
                  activeSection === item.id
                    ? "bg-medical-100 text-medical-700 font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1">
        <div className="p-6">
          {/* Modern Header */}
          <ModernPageHeader
            title={navigationItems.find(item => item.id === activeSection)?.label || "Patient Overview"}
            description={`${patient.firstName} ${patient.lastName} - ${calculateAge(patient.dateOfBirth)} years old`}
            icon={navigationItems.find(item => item.id === activeSection)?.icon || <User className="h-5 w-5" />}
            variant="primary"
            breadcrumbs={[
              { label: "My Patients", href: "/staff/patients" },
              { label: `${patient.firstName} ${patient.lastName}`, href: "#" }
            ]}
          />

          {/* Dynamic Content */}
          <div className="pb-20">
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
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
  return (
    <ModernSectionCard
      title="Treatment Notes"
      description={`Clinical notes and treatment history for ${patient?.firstName} ${patient?.lastName}`}
      icon={FileText}
      variant="info"
    >
        <div className="space-y-4">
          {notes.length > 0 ? (
            notes.map((note) => (
              <div key={note.noteId} className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-medium">{note.title}</h4>
                  <Badge variant="secondary" className="text-xs capitalize">
                    {note.category}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  {new Date(note.createdAt).toLocaleDateString()} • {note.createdByName}
                </p>
                <p className="text-sm whitespace-pre-wrap">{note.content}</p>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2" />
              <p>No treatment notes available</p>
            </div>
          )}
        </div>
    </ModernSectionCard>
  );
}