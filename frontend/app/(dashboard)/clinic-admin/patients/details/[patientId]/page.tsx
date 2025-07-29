"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectCurrentUser, selectUserClinic } from "@/store/slices/authSlice";
import { useGetPatientByIdQuery, useUpdatePatientMutation } from "@/store/api/patientsApi";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetTreatmentNotesQuery, useCreateTreatmentNoteMutation } from "@/store/api/treatmentNotesApi";
import { useGetPatientRecallsQuery, useCreatePatientRecallMutation, useSendRecallNotificationMutation } from "@/store/api/patientRecallsApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  User,
  FileText,
  Heart,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Activity,
  Pill,
  AlertTriangle,
  Download,
  Edit,
  Save,
  X,
  Plus,
  Trash2,
  Eye,
  Clock,
  DollarSign,
  CreditCard,
  MessageSquare,
  Bell,
  Folder,
  Send,
  Loader2,
  Printer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/useToast";
import CasesSection from "./components/CasesSection";
import InvoicesSection from "./components/InvoicesSection";
import PaymentsSection from "./components/PaymentsSection";
import FilesSection from "./components/FilesSection";

interface NavigationItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const navigationItems: NavigationItem[] = [
  { id: "details", label: "Patient Details", icon: <User className="h-4 w-4" /> },
  { id: "medical-history", label: "Medical History", icon: <Heart className="h-4 w-4" /> },
  { id: "treatment-notes", label: "Treatment Notes", icon: <FileText className="h-4 w-4" /> },
  { id: "files", label: "Files", icon: <Folder className="h-4 w-4" /> },
  { id: "appointments", label: "Appointments", icon: <Calendar className="h-4 w-4" /> },
  { id: "cases", label: "Cases", icon: <Activity className="h-4 w-4" /> },
  { id: "invoices", label: "Invoices", icon: <FileText className="h-4 w-4" /> },
  { id: "payments", label: "Payments", icon: <CreditCard className="h-4 w-4" /> },
  { id: "recalls", label: "Recalls", icon: <Bell className="h-4 w-4" /> },
];

export default function PatientDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);
  
  const patientId = params.patientId as string;
  const initialSection = searchParams.get("section") || "details";
  const [activeSection, setActiveSection] = useState(initialSection);

  // Data queries
  const { data: patientData, isLoading: isLoadingPatient } = useGetPatientByIdQuery(
    patientId,
    { skip: !patientId }
  );

  const { data: appointmentsData, isLoading: isLoadingAppointments } = useGetAppointmentsQuery(
    { patientId: patientId },
    { skip: !patientId }
  );

  // Authorization check
  if (!["clinic_admin", "super_admin", "staff"].includes(userRole || "")) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">Access Denied</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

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

  const renderContent = () => {
    switch (activeSection) {
      case "details":
        return <PatientDetailsSection patient={patient} />;
      case "medical-history":
        return <MedicalHistorySection patient={patient} />;
      case "treatment-notes":
        return <TreatmentNotesSection patient={patient} />;
      case "files":
        return <FilesSection patient={patient} />;
      case "appointments":
        return <AppointmentsSection patient={patient} appointments={appointmentsData?.appointments || []} />;
      case "cases":
        return <CasesSection patient={patient} />;
      case "invoices":
        return <InvoicesSection patient={patient} />;
      case "payments":
        return <PaymentsSection patient={patient} />;
      case "recalls":
        return <RecallsSection patient={patient} />;
      default:
        return <PatientDetailsSection patient={patient} />;
    }
  };

  if (isLoadingPatient) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Activity className="mx-auto h-8 w-8 text-muted-foreground animate-spin" />
          <p className="mt-2 text-sm text-muted-foreground">Loading patient details...</p>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">Patient Not Found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The patient you&apos;re looking for doesn&apos;t exist or you don&apos;t have permission to view it.
          </p>
          <Button 
            className="mt-4" 
            onClick={() => router.push("/clinic-admin/patients")}
          >
            Back to Patients
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex -m-4">
      {/* Left Sidebar Navigation - Fixed */}
      <div className="w-64 bg-background border-r sticky top-0 h-[calc(100vh-4rem)]">
        {/* Patient Header */}
        <div className="p-6 border-b">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-medical-500 rounded-full flex items-center justify-center">
              <span className="text-lg font-medium text-white">
                {patient.firstName?.charAt(0)}{patient.lastName?.charAt(0)}
              </span>
            </div>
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
          {/* Header with breadcrumb */}
          <div className="mb-6">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-2">
              <button
                onClick={() => router.push("/clinic-admin/patients")}
                className="hover:text-foreground"
              >
                Patients
              </button>
              <span>/</span>
              <span>{patient.firstName} {patient.lastName}</span>
              <span>/</span>
              <span className="text-foreground font-medium">
                {navigationItems.find(item => item.id === activeSection)?.label}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              {navigationItems.find(item => item.id === activeSection)?.label}
            </h1>
          </div>

          {/* Dynamic Content */}
          <div className="pb-20">
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  );
}

// Patient Details Section Component
function PatientDetailsSection({ patient }: { patient: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(patient || {});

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

  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Patient demographic and contact information</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? <X className="h-4 w-4 mr-2" /> : <Edit className="h-4 w-4 mr-2" />}
            {isEditing ? "Cancel" : "Edit"}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                {isEditing ? (
                  <div className="flex gap-2">
                    <Input
                      placeholder="First Name"
                      value={editData.firstName || ""}
                      onChange={(e) => setEditData({...editData, firstName: e.target.value})}
                    />
                    <Input
                      placeholder="Last Name"
                      value={editData.lastName || ""}
                      onChange={(e) => setEditData({...editData, lastName: e.target.value})}
                    />
                  </div>
                ) : (
                  <p className="text-sm font-medium">{patient?.firstName} {patient?.lastName}</p>
                )}
              </div>

              <div>
                <Label>Date of Birth</Label>
                {isEditing ? (
                  <Input
                    type="date"
                    value={editData.dateOfBirth || ""}
                    onChange={(e) => setEditData({...editData, dateOfBirth: e.target.value})}
                  />
                ) : (
                  <p className="text-sm">
                    {patient?.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : "Not provided"} 
                    ({calculateAge(patient?.dateOfBirth)} years old)
                  </p>
                )}
              </div>

              <div>
                <Label>Gender</Label>
                {isEditing ? (
                  <select
                    className="w-full px-3 py-2 border rounded-md"
                    value={editData.gender || ""}
                    onChange={(e) => setEditData({...editData, gender: e.target.value})}
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                ) : (
                  <p className="text-sm capitalize">{patient?.gender || "Not specified"}</p>
                )}
              </div>

              <div>
                <Label>Blood Type</Label>
                {isEditing ? (
                  <select
                    className="w-full px-3 py-2 border rounded-md"
                    value={editData.bloodType || ""}
                    onChange={(e) => setEditData({...editData, bloodType: e.target.value})}
                  >
                    <option value="">Select Blood Type</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                ) : (
                  <Badge variant="outline" className="font-mono">
                    {patient?.bloodType || "Unknown"}
                  </Badge>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label>Email</Label>
                {isEditing ? (
                  <Input
                    type="email"
                    value={editData.email || ""}
                    onChange={(e) => setEditData({...editData, email: e.target.value})}
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{patient?.email}</span>
                  </div>
                )}
              </div>

              <div>
                <Label>Phone Number</Label>
                {isEditing ? (
                  <Input
                    type="tel"
                    value={editData.phoneNumber || ""}
                    onChange={(e) => setEditData({...editData, phoneNumber: e.target.value})}
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{patient?.phoneNumber}</span>
                  </div>
                )}
              </div>

              <div>
                <Label>Address</Label>
                {isEditing ? (
                  <Textarea
                    value={editData.address || ""}
                    onChange={(e) => setEditData({...editData, address: e.target.value})}
                    rows={3}
                  />
                ) : (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <span className="text-sm">{patient?.address || "Not provided"}</span>
                  </div>
                )}
              </div>

              <div>
                <Label>Registration Date</Label>
                <p className="text-sm text-muted-foreground">
                  {patient?.createdAt ? new Date(patient.createdAt).toLocaleDateString() : "Unknown"}
                </p>
              </div>
            </div>
          </div>

          {isEditing && (
            <div className="flex gap-2 mt-6 pt-4 border-t">
              <Button size="sm">
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
              <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Emergency Contact */}
      <Card>
        <CardHeader>
          <CardTitle>Emergency Contact</CardTitle>
          <CardDescription>Primary emergency contact information</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Contact Name</Label>
              <p className="text-sm">{patient?.emergencyContact || "Not provided"}</p>
            </div>
            <div>
              <Label>Contact Phone</Label>
              <p className="text-sm">{patient?.emergencyPhone || "Not provided"}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Placeholder components for other sections
function MedicalHistorySection({ patient }: { patient: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [medicalHistory, setMedicalHistory] = useState(patient?.medicalHistory || "");
  const [allergies, setAllergies] = useState(patient?.allergies || "");
  const [updatePatient, { isLoading: isUpdating }] = useUpdatePatientMutation();
  const { toast } = useToast();

  useEffect(() => {
    if (patient) {
      setMedicalHistory(patient.medicalHistory || "");
      setAllergies(patient.allergies || "");
    }
  }, [patient]);

  const handleSave = async () => {
    try {
      await updatePatient({
        patientId: patient.patientId,
        data: {
          medicalHistory,
          allergies
        }
      }).unwrap();
      
      toast.success("Medical history updated successfully");
      setIsEditing(false);
    } catch (error: any) {
      toast.error(error.data?.error || "Failed to update medical history");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Medical History</CardTitle>
            <CardDescription>Complete medical history and conditions</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => isEditing ? setIsEditing(false) : setIsEditing(true)}
            disabled={isUpdating}
          >
            {isEditing ? <X className="h-4 w-4 mr-2" /> : <Edit className="h-4 w-4 mr-2" />}
            {isEditing ? "Cancel" : "Edit"}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label>Medical History</Label>
              {isEditing ? (
                <Textarea
                  value={medicalHistory}
                  onChange={(e) => setMedicalHistory(e.target.value)}
                  rows={6}
                  className="mt-2"
                  placeholder="Enter medical history, conditions, surgeries, etc."
                />
              ) : (
                <div className="mt-2 p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">
                    {medicalHistory || "No medical history recorded"}
                  </p>
                </div>
              )}
            </div>
            <div>
              <Label>Known Allergies</Label>
              {isEditing ? (
                <Textarea
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  rows={3}
                  className="mt-2"
                  placeholder="Enter known allergies, drug reactions, etc."
                />
              ) : (
                <div className="mt-2 p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">
                    {allergies || "No known allergies"}
                  </p>
                </div>
              )}
            </div>

            {isEditing && (
              <div className="flex gap-2 pt-4 border-t">
                <Button onClick={handleSave} disabled={isUpdating}>
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Changes
                </Button>
                <Button variant="outline" onClick={() => setIsEditing(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function TreatmentNotesSection({ patient }: { patient: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [newNote, setNewNote] = useState({
    title: "",
    content: "",
    category: "consultation" as const
  });
  const { toast } = useToast();
  
  // Use the new treatment notes API
  const { data: notesData, isLoading } = useGetTreatmentNotesQuery(
    { patientId: patient.patientId },
    { skip: !patient?.patientId }
  );
  const [createNote, { isLoading: isCreating }] = useCreateTreatmentNoteMutation();

  const handleAddNote = async () => {
    if (!newNote.title.trim() || !newNote.content.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      await createNote({
        patientId: patient.patientId,
        title: newNote.title,
        content: newNote.content,
        category: newNote.category,
        priority: 'medium'
      }).unwrap();

      setNewNote({ title: "", content: "", category: "consultation" });
      setIsEditing(false);
      toast.success("Treatment note added successfully");
    } catch (error: any) {
      toast.error(error.data?.error || "Failed to add treatment note");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Treatment Notes</CardTitle>
            <CardDescription>Clinical notes and treatment history</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
            {isEditing ? "Cancel" : "Add Note"}
          </Button>
        </CardHeader>
        <CardContent>
          {isEditing && (
            <div className="space-y-4 p-4 border rounded-lg mb-6">
              <div>
                <Label>Note Title</Label>
                <Input
                  value={newNote.title}
                  onChange={(e) => setNewNote(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter note title"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Category</Label>
                <select
                  value={newNote.category}
                  onChange={(e) => setNewNote(prev => ({ ...prev, category: e.target.value as any }))}
                  className="w-full px-3 py-2 border rounded-md mt-1"
                >
                  <option value="consultation">Consultation</option>
                  <option value="diagnosis">Diagnosis</option>
                  <option value="treatment">Treatment</option>
                  <option value="medication">Medication</option>
                  <option value="procedure">Procedure</option>
                  <option value="follow-up">Follow-up</option>
                </select>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  value={newNote.content}
                  onChange={(e) => setNewNote(prev => ({ ...prev, content: e.target.value }))}
                  rows={4}
                  className="mt-1"
                  placeholder="Enter treatment notes"
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleAddNote} disabled={isCreating}>
                  {isCreating ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Note
                </Button>
                <Button variant="outline" onClick={() => setIsEditing(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="text-center py-8">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
              <p className="text-muted-foreground">Loading treatment notes...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {!notesData?.notes || notesData.notes.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2" />
                  <p>No treatment notes recorded yet</p>
                </div>
              ) : (
                notesData.notes.map((note) => (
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
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}



function AppointmentsSection({ patient, appointments }: { patient: any, appointments: any[] }) {
  const [filter, setFilter] = useState('all');
  const router = useRouter();

  const filteredAppointments = appointments.filter(apt => {
    const aptDate = new Date(apt.appointmentDate);
    const today = new Date();
    
    if (filter === 'past') return aptDate < today;
    if (filter === 'future') return aptDate >= today;
    return true;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'scheduled': return 'bg-blue-100 text-blue-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Appointments</CardTitle>
          <CardDescription>Patient appointment history and upcoming appointments</CardDescription>
        </div>
        <div className="flex gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 py-2 border rounded-md text-sm"
          >
            <option value="all">All Appointments</option>
            <option value="past">Past</option>
            <option value="future">Upcoming</option>
          </select>
          <Button size="sm" onClick={() => router.push(`/clinic-admin/appointments/new?patientId=${patient.patientId}`)}>
            <Plus className="h-4 w-4 mr-2" />
            New Appointment
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {filteredAppointments.length > 0 ? (
            filteredAppointments.map((appointment, index) => (
              <div key={index} className="p-4 border rounded-lg hover:bg-muted/50">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-medium">{appointment.type}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(appointment.appointmentDate).toLocaleDateString()} at{' '}
                      {new Date(appointment.appointmentDate).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <Badge className={getStatusColor(appointment.status)}>
                    {appointment.status}
                  </Badge>
                </div>
                {appointment.notes && (
                  <p className="text-sm text-muted-foreground mt-2">{appointment.notes}</p>
                )}
                <div className="flex justify-between items-center mt-3">
                  <p className="text-xs text-muted-foreground">
                    Duration: {appointment.duration} minutes
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push(`/clinic-admin/patients/appointments/${patient.patientId}`)}
                  >
                    View Details
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="h-8 w-8 mx-auto mb-2" />
              <p>No appointments found</p>
              <Button className="mt-4" size="sm" onClick={() => router.push(`/clinic-admin/appointments/new?patientId=${patient.patientId}`)}>
                <Plus className="h-4 w-4 mr-2" />
                Schedule First Appointment
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function RecallsSection({ patient }: { patient: any }) {
  const [isAdding, setIsAdding] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('dueDate');
  const [newRecall, setNewRecall] = useState({
    type: 'checkup' as const,
    title: '',
    description: '',
    dueDate: '',
    priority: 'medium' as const
  });
  const { toast } = useToast();

  // Use the patient recalls API
  const { data: recallsData, isLoading } = useGetPatientRecallsQuery(
    { patientId: patient.patientId },
    { skip: !patient?.patientId }
  );
  const [createRecall, { isLoading: isCreating }] = useCreatePatientRecallMutation();
  const [sendNotification] = useSendRecallNotificationMutation();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      case 'overdue':
        return 'bg-red-100 text-red-700';
      case 'scheduled':
        return 'bg-blue-100 text-blue-700';
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'cancelled':
        return 'bg-gray-100 text-gray-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500';
      case 'medium':
        return 'bg-yellow-500';
      case 'low':
        return 'bg-green-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getRecallIcon = (type: string) => {
    switch (type) {
      case 'checkup':
        return <Heart className="h-4 w-4" />;
      case 'followup':
        return <Activity className="h-4 w-4" />;
      case 'vaccination':
        return <Pill className="h-4 w-4" />;
      case 'screening':
        return <Eye className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const handleCreateRecall = async () => {
    if (!newRecall.title.trim()) {
      toast.error("Recall title is required");
      return;
    }

    if (!newRecall.dueDate) {
      toast.error("Due date is required");
      return;
    }

    try {
      await createRecall({
        patientId: patient.patientId,
        type: newRecall.type,
        title: newRecall.title,
        description: newRecall.description,
        dueDate: new Date(newRecall.dueDate).toISOString(),
        priority: newRecall.priority,
        reminderIntervalDays: 7,
        autoSendReminder: true,
        notificationMethod: 'email'
      }).unwrap();

      setNewRecall({
        type: 'checkup',
        title: '',
        description: '',
        dueDate: '',
        priority: 'medium'
      });
      setIsAdding(false);
      toast.success("Recall created successfully");
    } catch (error: any) {
      toast.error(error.data?.error || "Failed to create recall");
    }
  };

  const handleSendNotification = async (recall: any) => {
    toast.info(`Sending notification for ${recall.title}...`);
    
    try {
      await sendNotification({
        patientId: patient.patientId,
        recallId: recall.recallId,
        data: {
          method: 'email'
        }
      }).unwrap();
      
      toast.success(`Notification sent to ${patient.firstName} ${patient.lastName}`);
    } catch (error: any) {
      toast.error(error.data?.error || "Failed to send notification");
    }
  };

  const recalls = recallsData?.recalls || [];

  const filteredRecalls = recalls
    .filter(recall => {
      const matchesSearch = recall.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (recall.description && recall.description.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus = statusFilter === 'all' || recall.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'dueDate':
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        case 'priority':
          const priorityOrder = { high: 3, medium: 2, low: 1 };
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        case 'status':
          return a.status.localeCompare(b.status);
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });

  const overdueCount = recalls.filter(r => r.status === 'overdue').length;
  const pendingCount = recalls.filter(r => r.status === 'pending').length;
  const scheduledCount = recalls.filter(r => r.status === 'scheduled').length;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Recalls</CardTitle>
          <CardDescription>Patient recall notices and reminders</CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsAdding(!isAdding)}
        >
          {isAdding ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          {isAdding ? 'Cancel' : 'Add Recall'}
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-red-600">{overdueCount}</div>
            <div className="text-sm text-muted-foreground">Overdue</div>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">{pendingCount}</div>
            <div className="text-sm text-muted-foreground">Pending</div>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{scheduledCount}</div>
            <div className="text-sm text-muted-foreground">Scheduled</div>
          </div>
        </div>

        {isAdding && (
          <div className="space-y-4 p-4 border rounded-lg mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Recall Title *</Label>
                <Input
                  value={newRecall.title}
                  onChange={(e) => setNewRecall(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter recall title"
                />
              </div>
              <div>
                <Label>Type</Label>
                <select
                  value={newRecall.type}
                  onChange={(e) => setNewRecall(prev => ({ ...prev, type: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="checkup">Checkup</option>
                  <option value="followup">Follow-up</option>
                  <option value="vaccination">Vaccination</option>
                  <option value="screening">Screening</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Due Date *</Label>
                <Input
                  type="datetime-local"
                  value={newRecall.dueDate}
                  onChange={(e) => setNewRecall(prev => ({ ...prev, dueDate: e.target.value }))}
                />
              </div>
              <div>
                <Label>Priority</Label>
                <select
                  value={newRecall.priority}
                  onChange={(e) => setNewRecall(prev => ({ ...prev, priority: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div>
              <Label>Description</Label>
              <Textarea
                value={newRecall.description}
                onChange={(e) => setNewRecall(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
                placeholder="Enter recall description"
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={handleCreateRecall} disabled={isCreating}>
                {isCreating ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Create Recall
              </Button>
              <Button variant="outline" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1">
            <Input
              placeholder="Search recalls..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              <option value="dueDate">Sort by Due Date</option>
              <option value="priority">Sort by Priority</option>
              <option value="status">Sort by Status</option>
              <option value="title">Sort by Title</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
            <p className="text-muted-foreground">Loading recalls...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRecalls.length > 0 ? (
              filteredRecalls.map((recall) => (
                <div key={recall.recallId} className="border rounded-lg p-4 hover:bg-muted/50">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-start gap-3">
                      <div className="flex items-center gap-2">
                        {getRecallIcon(recall.type)}
                        <div className={`w-3 h-3 rounded-full ${getPriorityColor(recall.priority)}`} />
                      </div>
                      <div>
                        <h4 className="font-medium">{recall.title}</h4>
                        <p className="text-sm text-muted-foreground capitalize">
                          {recall.type} • Due: {new Date(recall.dueDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(recall.status)}>
                        {recall.status}
                      </Badge>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSendNotification(recall)}
                          title="Send Notification"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Edit Recall"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {recall.description && (
                    <p className="text-sm text-muted-foreground mb-3">{recall.description}</p>
                  )}

                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <div className="flex gap-4">
                      <span>Created: {new Date(recall.createdAt).toLocaleDateString()}</span>
                      {recall.lastNotified && (
                        <span>Last Notified: {new Date(recall.lastNotified).toLocaleDateString()}</span>
                      )}
                    </div>
                    <span>Notifications Sent: {recall.notificationCount}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Bell className="h-8 w-8 mx-auto mb-2" />
                <p>
                  {searchTerm || statusFilter !== 'all' 
                    ? 'No recalls match your search criteria' 
                    : 'No recalls found'}
                </p>
                <p className="text-xs">
                  {!searchTerm && statusFilter === 'all' && 'Click &quot;Add Recall&quot; to create reminders'}
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}