"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectCurrentUser, selectUserClinic } from "@/store/slices/authSlice";
import { useGetPatientByIdQuery } from "@/store/api/patientsApi";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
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
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/useToast";

interface NavigationItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const navigationItems: NavigationItem[] = [
  { id: "details", label: "Patient Details", icon: <User className="h-4 w-4" /> },
  { id: "medical-history", label: "Medical History", icon: <Heart className="h-4 w-4" /> },
  { id: "treatment-notes", label: "Treatment Notes", icon: <FileText className="h-4 w-4" /> },
  { id: "forms", label: "Forms", icon: <Folder className="h-4 w-4" /> },
  { id: "letters", label: "Letters", icon: <Mail className="h-4 w-4" /> },
  { id: "files", label: "Files", icon: <Folder className="h-4 w-4" /> },
  { id: "appointments", label: "Appointments", icon: <Calendar className="h-4 w-4" /> },
  { id: "cases", label: "Cases", icon: <Activity className="h-4 w-4" /> },
  { id: "invoices", label: "Invoices", icon: <FileText className="h-4 w-4" /> },
  { id: "payments", label: "Payments", icon: <CreditCard className="h-4 w-4" /> },
  { id: "account-statement", label: "Account Statement", icon: <DollarSign className="h-4 w-4" /> },
  { id: "recalls", label: "Recalls", icon: <Bell className="h-4 w-4" /> },
  { id: "communications", label: "Communications", icon: <MessageSquare className="h-4 w-4" /> },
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
            You don't have permission to access this page.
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
      case "forms":
        return <FormsSection patient={patient} />;
      case "letters":
        return <LettersSection patient={patient} />;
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
      case "account-statement":
        return <AccountStatementSection patient={patient} />;
      case "recalls":
        return <RecallsSection patient={patient} />;
      case "communications":
        return <CommunicationsSection patient={patient} />;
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
            The patient you're looking for doesn't exist or you don't have permission to view it.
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
    <div className="flex-1 flex h-screen overflow-hidden">
      {/* Left Sidebar Navigation */}
      <div className="w-64 bg-background border-r overflow-y-auto">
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
      <div className="flex-1 overflow-y-auto">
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
          {renderContent()}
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
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Medical History</CardTitle>
          <CardDescription>Complete medical history and conditions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label>Medical History</Label>
              <div className="mt-2 p-4 bg-muted/50 rounded-lg">
                <p className="text-sm">
                  {patient?.medicalHistory || "No medical history recorded"}
                </p>
              </div>
            </div>
            <div>
              <Label>Known Allergies</Label>
              <div className="mt-2 p-4 bg-muted/50 rounded-lg">
                <p className="text-sm">
                  {patient?.allergies || "No known allergies"}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function TreatmentNotesSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Treatment Notes</CardTitle>
        <CardDescription>Clinical notes and treatment history</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Treatment notes will be displayed here. This section will show chronological treatment records.
        </p>
      </CardContent>
    </Card>
  );
}

function FormsSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Forms</CardTitle>
        <CardDescription>Patient forms and documents</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Patient forms will be displayed here. This includes consent forms, intake forms, etc.
        </p>
      </CardContent>
    </Card>
  );
}

function LettersSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Letters</CardTitle>
        <CardDescription>Correspondence and letters</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Patient correspondence will be displayed here.
        </p>
      </CardContent>
    </Card>
  );
}

function FilesSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Files</CardTitle>
        <CardDescription>Uploaded files and attachments</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Patient files will be displayed here.
        </p>
      </CardContent>
    </Card>
  );
}

function AppointmentsSection({ patient, appointments }: { patient: any, appointments: any[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Appointments</CardTitle>
        <CardDescription>Patient appointment history and upcoming appointments</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {appointments.length > 0 ? (
            appointments.map((appointment, index) => (
              <div key={index} className="p-4 border rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{appointment.type}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(appointment.appointmentDate).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="outline">
                    {appointment.status}
                  </Badge>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No appointments found</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function CasesSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cases</CardTitle>
        <CardDescription>Patient cases and treatments</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Patient cases will be displayed here.
        </p>
      </CardContent>
    </Card>
  );
}

function InvoicesSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Invoices</CardTitle>
        <CardDescription>Patient billing and invoices</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Patient invoices will be displayed here.
        </p>
      </CardContent>
    </Card>
  );
}

function PaymentsSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payments</CardTitle>
        <CardDescription>Payment history and records</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Payment records will be displayed here.
        </p>
      </CardContent>
    </Card>
  );
}

function AccountStatementSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Account Statement</CardTitle>
        <CardDescription>Financial account summary</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Account statement will be displayed here.
        </p>
      </CardContent>
    </Card>
  );
}

function RecallsSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recalls</CardTitle>
        <CardDescription>Patient recall notices and reminders</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Patient recalls will be displayed here.
        </p>
      </CardContent>
    </Card>
  );
}

function CommunicationsSection({ patient }: { patient: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Communications</CardTitle>
        <CardDescription>Messages and communication history</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Communication history will be displayed here.
        </p>
      </CardContent>
    </Card>
  );
}