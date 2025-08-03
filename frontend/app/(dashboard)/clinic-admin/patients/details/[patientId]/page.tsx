"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import {
  useGetPatientByIdQuery,
  useUpdatePatientMutation,
} from "@/store/api/patientsApi";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import {
  useGetTreatmentNotesQuery,
  useCreateTreatmentNoteMutation,
} from "@/store/api/treatmentNotesApi";
import {
  useGetPatientRecallsQuery,
  useCreatePatientRecallMutation,
  useSendRecallNotificationMutation,
} from "@/store/api/patientRecallsApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ModernPageHeader,
  ModernSectionCard,
  ModernFormSection,
} from "@/components/ui/modern/ModernComponents";
import {
  designSystem,
  getColorScheme,
  getStatusColor,
} from "@/lib/designSystem";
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
  {
    id: "details",
    label: "Patient Details",
    icon: <User className="h-4 w-4" />,
  },
  {
    id: "medical-history",
    label: "Medical History",
    icon: <Heart className="h-4 w-4" />,
  },
  {
    id: "treatment-notes",
    label: "Treatment Notes",
    icon: <FileText className="h-4 w-4" />,
  },
  { id: "files", label: "Files", icon: <Folder className="h-4 w-4" /> },
  {
    id: "appointments",
    label: "Appointments",
    icon: <Calendar className="h-4 w-4" />,
  },
  { id: "cases", label: "Cases", icon: <Activity className="h-4 w-4" /> },
  { id: "invoices", label: "Invoices", icon: <FileText className="h-4 w-4" /> },
  {
    id: "payments",
    label: "Payments",
    icon: <CreditCard className="h-4 w-4" />,
  },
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
  const { data: patientData, isLoading: isLoadingPatient } =
    useGetPatientByIdQuery(patientId, { skip: !patientId });

  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery({ patientId: patientId }, { skip: !patientId });

  // Authorization check
  if (!["clinic_admin", "super_admin", "staff"].includes(userRole || "")) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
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
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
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
        return (
          <AppointmentsSection
            patient={patient}
            appointments={appointmentsData?.appointments || []}
          />
        );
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
          <p className="mt-2 text-sm text-muted-foreground">
            Loading patient details...
          </p>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Patient Not Found
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The patient you&apos;re looking for doesn&apos;t exist or you
            don&apos;t have permission to view it.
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
    <div className="h-full bg-gray-50">
      <div className="flex -m-4">
        {/* Modern Left Sidebar Navigation - Fixed */}
        <div className="w-72 bg-white border-r border-gray-200 sticky top-0 h-[calc(100vh-4rem)] shadow-sm">
          {/* Modern Patient Header */}
          <div className="p-6 border-b border-gray-200 bg-gradient-to-br from-blue-50 to-indigo-50">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
                <span className="text-xl font-bold text-white">
                  {patient.firstName?.charAt(0)}
                  {patient.lastName?.charAt(0)}
                </span>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900">
                  {patient.firstName} {patient.lastName}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    🎂 {calculateAge(patient.dateOfBirth)} years old
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold border ${
                      getColorScheme(
                        getStatusColor(patient.status || "active") as any
                      ).bg
                    } ${
                      getColorScheme(
                        getStatusColor(patient.status || "active") as any
                      ).text
                    } ${
                      getColorScheme(
                        getStatusColor(patient.status || "active") as any
                      ).border
                    }`}
                  >
                    <div
                      className={`w-1.5 h-1.5 rounded-full mr-1 ${getColorScheme(
                        getStatusColor(patient.status || "active") as any
                      )
                        .bg.replace("bg-", "bg-")
                        .replace("-50", "-500")}`}
                    ></div>
                    {(patient.status || "active").charAt(0).toUpperCase() +
                      (patient.status || "active").slice(1)}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-1 font-mono">
                  ID: {patient.patientId.slice(0, 8)}
                </p>
              </div>
            </div>
          </div>

          {/* Modern Navigation Menu */}
          <div className="p-4">
            <nav className="space-y-1">
              {navigationItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-sm rounded-xl transition-all duration-200 ${
                    activeSection === item.id
                      ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 font-medium"
                  }`}
                >
                  <div
                    className={`${
                      activeSection === item.id ? "text-white" : "text-gray-500"
                    }`}
                  >
                    {item.icon}
                  </div>
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Modern Main Content Area */}
        <div className="flex-1 bg-white">
          <div className="p-6">
            {/* Modern Header with breadcrumb */}
            <div className="mb-6">
              <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-3">
                <button
                  onClick={() => router.push("/clinic-admin/patients")}
                  className="hover:text-blue-600 transition-colors duration-200 font-medium"
                >
                  Patients
                </button>
                <span className="text-gray-400">/</span>
                <span className="text-gray-700 font-medium">
                  {patient.firstName} {patient.lastName}
                </span>
                <span className="text-gray-400">/</span>
                <span className="text-blue-600 font-semibold">
                  {
                    navigationItems.find((item) => item.id === activeSection)
                      ?.label
                  }
                </span>
              </nav>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {
                      navigationItems.find((item) => item.id === activeSection)
                        ?.label
                    }
                  </h1>
                  <p className="text-gray-600">
                    Comprehensive patient information and medical records
                    management
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => router.push("/clinic-admin/patients")}
                    className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
                  >
                    <User className="mr-2 h-4 w-4" />
                    Back to Patients
                  </Button>
                  <Button
                    onClick={() =>
                      router.push(`/clinic-admin/patients/edit/${patientId}`)
                    }
                    className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Patient
                  </Button>
                </div>
              </div>
            </div>

            {/* Modern Dynamic Content */}
            <div className="pb-20">{renderContent()}</div>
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
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }
    return age;
  };

  return (
    <div className="space-y-6">
      {/* Modern Basic Information */}
      <ModernSectionCard
        title="Basic Information"
        description="Patient demographic details, contact information, and personal data for comprehensive care"
        icon={User}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
            className="h-10 px-4 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
          >
            {isEditing ? (
              <X className="h-4 w-4 mr-2" />
            ) : (
              <Edit className="h-4 w-4 mr-2" />
            )}
            {isEditing ? "Cancel" : "Edit"}
          </Button>
        }
      >
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                {isEditing ? (
                  <div className="flex gap-2">
                    <Input
                      placeholder="First Name"
                      value={editData.firstName || ""}
                      onChange={(e) =>
                        setEditData({ ...editData, firstName: e.target.value })
                      }
                    />
                    <Input
                      placeholder="Last Name"
                      value={editData.lastName || ""}
                      onChange={(e) =>
                        setEditData({ ...editData, lastName: e.target.value })
                      }
                    />
                  </div>
                ) : (
                  <p className="text-sm font-medium">
                    {patient?.firstName} {patient?.lastName}
                  </p>
                )}
              </div>

              <div>
                <Label>Date of Birth</Label>
                {isEditing ? (
                  <Input
                    type="date"
                    value={editData.dateOfBirth || ""}
                    onChange={(e) =>
                      setEditData({ ...editData, dateOfBirth: e.target.value })
                    }
                  />
                ) : (
                  <p className="text-sm">
                    {patient?.dateOfBirth
                      ? new Date(patient.dateOfBirth).toLocaleDateString()
                      : "Not provided"}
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
                    onChange={(e) =>
                      setEditData({ ...editData, gender: e.target.value })
                    }
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                ) : (
                  <p className="text-sm capitalize">
                    {patient?.gender || "Not specified"}
                  </p>
                )}
              </div>

              <div>
                <Label>Blood Type</Label>
                {isEditing ? (
                  <select
                    className="w-full px-3 py-2 border rounded-md"
                    value={editData.bloodType || ""}
                    onChange={(e) =>
                      setEditData({ ...editData, bloodType: e.target.value })
                    }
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
                    onChange={(e) =>
                      setEditData({ ...editData, email: e.target.value })
                    }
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
                    onChange={(e) =>
                      setEditData({ ...editData, phoneNumber: e.target.value })
                    }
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
                    onChange={(e) =>
                      setEditData({ ...editData, address: e.target.value })
                    }
                    rows={3}
                  />
                ) : (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <span className="text-sm">
                      {patient?.address || "Not provided"}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <Label>Registration Date</Label>
                <p className="text-sm text-muted-foreground">
                  {patient?.createdAt
                    ? new Date(patient.createdAt).toLocaleDateString()
                    : "Unknown"}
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </ModernSectionCard>

      {/* Modern Emergency Contact */}
      <ModernSectionCard
        title="Emergency Contact Information"
        description="Primary emergency contact person for medical emergencies and urgent situations"
        icon={Phone}
      >
        <div className="p-6">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span className="text-sm font-medium text-amber-800">
                ⚠️ Emergency Contact Information
              </span>
            </div>
            <p className="text-sm text-amber-700 mt-2">
              This person will be contacted in case of medical emergencies when
              the patient cannot be reached.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="text-sm font-medium text-gray-700">
                Contact Name
              </Label>
              <div className="mt-2 flex items-center gap-2">
                <User className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-900">
                  {patient?.emergencyContact || "Not provided"}
                </span>
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-700">
                Contact Phone
              </Label>
              <div className="mt-2 flex items-center gap-2">
                <Phone className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-900">
                  {patient?.emergencyPhone || "Not provided"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </ModernSectionCard>
    </div>
  );
}

// Placeholder components for other sections
function MedicalHistorySection({ patient }: { patient: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [medicalHistory, setMedicalHistory] = useState(
    patient?.medicalHistory || ""
  );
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
          allergies,
        },
      }).unwrap();

      toast.success("Medical history updated successfully");
      setIsEditing(false);
    } catch (error: any) {
      toast.error(error.data?.error || "Failed to update medical history");
    }
  };

  return (
    <div className="space-y-6">
      <ModernSectionCard
        title="Medical History"
        description="Complete medical history, conditions, allergies, and health background for safe patient care"
        icon={Heart}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              isEditing ? setIsEditing(false) : setIsEditing(true)
            }
            disabled={isUpdating}
            className="h-10 px-4 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
          >
            {isEditing ? (
              <X className="h-4 w-4 mr-2" />
            ) : (
              <Edit className="h-4 w-4 mr-2" />
            )}
            {isEditing ? "Cancel" : "Edit"}
          </Button>
        }
      >
        <div className="p-6">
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
                <div className="mt-2 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-900 whitespace-pre-wrap leading-relaxed">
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
                <div className="mt-2 p-4 bg-gradient-to-br from-red-50 to-pink-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <span className="text-sm font-medium text-red-800">
                      Allergy Information
                    </span>
                  </div>
                  <p className="text-sm text-red-900 whitespace-pre-wrap leading-relaxed">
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
        </div>
      </ModernSectionCard>
    </div>
  );
}

function TreatmentNotesSection({ patient }: { patient: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [newNote, setNewNote] = useState({
    title: "",
    content: "",
    category: "consultation" as const,
  });
  const { toast } = useToast();

  // Use the new treatment notes API
  const { data: notesData, isLoading } = useGetTreatmentNotesQuery(
    { patientId: patient.patientId },
    { skip: !patient?.patientId }
  );
  const [createNote, { isLoading: isCreating }] =
    useCreateTreatmentNoteMutation();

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
        priority: "medium",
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
      <ModernSectionCard
        title="Treatment Notes"
        description="Clinical notes, treatment history, and session documentation for comprehensive care tracking"
        icon={FileText}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
            className="h-10 px-4 border-2 border-gray-300 hover:border-emerald-400 bg-white hover:bg-emerald-50 transition-all duration-200"
          >
            {isEditing ? (
              <X className="h-4 w-4 mr-2" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            {isEditing ? "Cancel" : "Add Note"}
          </Button>
        }
      >
        <div className="p-6">
          {isEditing && (
            <div className="space-y-4 p-6 bg-gradient-to-br from-emerald-50 to-green-50 border border-emerald-200 rounded-lg mb-6">
              <div>
                <Label>Note Title</Label>
                <Input
                  value={newNote.title}
                  onChange={(e) =>
                    setNewNote((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Enter note title"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Category</Label>
                <select
                  value={newNote.category}
                  onChange={(e) =>
                    setNewNote((prev) => ({
                      ...prev,
                      category: e.target.value as any,
                    }))
                  }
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
                  onChange={(e) =>
                    setNewNote((prev) => ({ ...prev, content: e.target.value }))
                  }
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
              <p className="text-muted-foreground">
                Loading treatment notes...
              </p>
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
                  <div
                    key={note.noteId}
                    className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow duration-200"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="font-semibold text-gray-900 text-lg">
                        {note.title}
                      </h4>
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                          getColorScheme(note.category as any).bg
                        } ${getColorScheme(note.category as any).text} ${
                          getColorScheme(note.category as any).border
                        }`}
                      >
                        <div
                          className={`w-1.5 h-1.5 rounded-full mr-1 ${getColorScheme(
                            note.category as any
                          )
                            .bg.replace("bg-", "bg-")
                            .replace("-50", "-500")}`}
                        ></div>
                        {note.category.charAt(0).toUpperCase() +
                          note.category.slice(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mb-4">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-600 font-medium">
                        {new Date(note.createdAt).toLocaleDateString()} •{" "}
                        {note.createdByName}
                      </span>
                    </div>
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {note.content}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </ModernSectionCard>
    </div>
  );
}

function AppointmentsSection({
  patient,
  appointments,
}: {
  patient: any;
  appointments: any[];
}) {
  const [filter, setFilter] = useState("all");
  const router = useRouter();

  const filteredAppointments = appointments.filter((apt) => {
    const aptDate = new Date(apt.appointmentDate);
    const today = new Date();

    if (filter === "past") return aptDate < today;
    if (filter === "future") return aptDate >= today;
    return true;
  });

  return (
    <ModernSectionCard
      title="Appointments"
      description="Patient appointment history, upcoming appointments, and comprehensive scheduling management"
      icon={Calendar}
      actions={
        <div className="flex items-center gap-3">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 py-2 border-2 border-gray-200 rounded-lg text-sm font-medium bg-white hover:border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
          >
            <option value="all">All Appointments</option>
            <option value="past">Past</option>
            <option value="future">Upcoming</option>
          </select>
          <Button
            size="sm"
            onClick={() =>
              router.push(
                `/clinic-admin/appointments/new?patientId=${patient.patientId}`
              )
            }
            className="h-10 px-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Appointment
          </Button>
        </div>
      }
    >
      <div className="p-6">
        <div className="space-y-4">
          {filteredAppointments.length > 0 ? (
            filteredAppointments.map((appointment, index) => (
              <div
                key={index}
                className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-blue-600" />
                      <p className="font-semibold text-gray-900 text-lg capitalize">
                        {appointment.type}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="h-4 w-4" />
                      <span className="font-medium">
                        {new Date(
                          appointment.appointmentDate
                        ).toLocaleDateString()}{" "}
                        at{" "}
                        {new Date(
                          appointment.appointmentDate
                        ).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                      getColorScheme(getStatusColor(appointment.status) as any)
                        .bg
                    } ${
                      getColorScheme(getStatusColor(appointment.status) as any)
                        .text
                    } ${
                      getColorScheme(getStatusColor(appointment.status) as any)
                        .border
                    }`}
                  >
                    <div
                      className={`w-2 h-2 rounded-full mr-2 ${getColorScheme(
                        getStatusColor(appointment.status) as any
                      )
                        .bg.replace("bg-", "bg-")
                        .replace("-50", "-500")}`}
                    ></div>
                    {appointment.status.charAt(0).toUpperCase() +
                      appointment.status.slice(1)}
                  </span>
                </div>
                {appointment.notes && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-3">
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {appointment.notes}
                    </p>
                  </div>
                )}
                <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-gray-400" />
                    <span className="text-sm font-medium text-gray-600">
                      Duration: {appointment.duration} minutes
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      router.push(
                        `/clinic-admin/patients/appointments/${patient.patientId}`
                      )
                    }
                    className="h-9 px-4 text-blue-600 hover:bg-blue-100 hover:text-blue-700 font-medium rounded-lg transition-all duration-200"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="h-8 w-8 mx-auto mb-2" />
              <p>No appointments found</p>
              <Button
                className="mt-4"
                size="sm"
                onClick={() =>
                  router.push(
                    `/clinic-admin/appointments/new?patientId=${patient.patientId}`
                  )
                }
              >
                <Plus className="h-4 w-4 mr-2" />
                Schedule First Appointment
              </Button>
            </div>
          )}
        </div>
      </div>
    </ModernSectionCard>
  );
}

function RecallsSection({ patient }: { patient: any }) {
  const [isAdding, setIsAdding] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("dueDate");
  const [newRecall, setNewRecall] = useState({
    type: "checkup" as const,
    title: "",
    description: "",
    dueDate: "",
    priority: "medium" as const,
  });
  const { toast } = useToast();

  // Use the patient recalls API
  const { data: recallsData, isLoading } = useGetPatientRecallsQuery(
    { patientId: patient.patientId },
    { skip: !patient?.patientId }
  );
  const [createRecall, { isLoading: isCreating }] =
    useCreatePatientRecallMutation();
  const [sendNotification] = useSendRecallNotificationMutation();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "pending";
      case "overdue":
        return "overdue";
      case "scheduled":
        return "scheduled";
      case "completed":
        return "completed";
      case "cancelled":
        return "cancelled";
      default:
        return "pending";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-500";
      case "medium":
        return "bg-yellow-500";
      case "low":
        return "bg-green-500";
      default:
        return "bg-gray-500";
    }
  };

  const getRecallIcon = (type: string) => {
    switch (type) {
      case "checkup":
        return <Heart className="h-4 w-4" />;
      case "followup":
        return <Activity className="h-4 w-4" />;
      case "vaccination":
        return <Pill className="h-4 w-4" />;
      case "screening":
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
        notificationMethod: "email",
      }).unwrap();

      setNewRecall({
        type: "checkup",
        title: "",
        description: "",
        dueDate: "",
        priority: "medium",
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
          method: "email",
        },
      }).unwrap();

      toast.success(
        `Notification sent to ${patient.firstName} ${patient.lastName}`
      );
    } catch (error: any) {
      toast.error(error.data?.error || "Failed to send notification");
    }
  };

  const recalls = recallsData?.recalls || [];

  const filteredRecalls = recalls
    .filter((recall) => {
      const matchesSearch =
        recall.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (recall.description &&
          recall.description.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus =
        statusFilter === "all" || recall.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "dueDate":
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        case "priority":
          const priorityOrder = { high: 3, medium: 2, low: 1 };
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        case "status":
          return a.status.localeCompare(b.status);
        case "title":
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });

  const overdueCount = recalls.filter((r) => r.status === "overdue").length;
  const pendingCount = recalls.filter((r) => r.status === "pending").length;
  const scheduledCount = recalls.filter((r) => r.status === "scheduled").length;

  return (
    <ModernSectionCard
      title="Recalls"
      description="Patient recall notices, reminders, and follow-up appointment management system"
      icon={Bell}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsAdding(!isAdding)}
          className="h-10 px-4 border-2 border-gray-300 hover:border-purple-400 bg-white hover:bg-purple-50 transition-all duration-200"
        >
          {isAdding ? (
            <X className="h-4 w-4 mr-2" />
          ) : (
            <Plus className="h-4 w-4 mr-2" />
          )}
          {isAdding ? "Cancel" : "Add Recall"}
        </Button>
      }
    >
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="text-center p-6 bg-gradient-to-br from-red-50 to-pink-50 border border-red-200 rounded-lg">
            <div className="w-12 h-12 mx-auto mb-3 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <div className="text-3xl font-bold text-red-600 mb-1">
              {overdueCount}
            </div>
            <div className="text-sm font-medium text-red-700">Overdue</div>
          </div>
          <div className="text-center p-6 bg-gradient-to-br from-yellow-50 to-amber-50 border border-yellow-200 rounded-lg">
            <div className="w-12 h-12 mx-auto mb-3 bg-yellow-100 rounded-full flex items-center justify-center">
              <Clock className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="text-3xl font-bold text-yellow-600 mb-1">
              {pendingCount}
            </div>
            <div className="text-sm font-medium text-yellow-700">Pending</div>
          </div>
          <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
            <div className="w-12 h-12 mx-auto mb-3 bg-blue-100 rounded-full flex items-center justify-center">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
            <div className="text-3xl font-bold text-blue-600 mb-1">
              {scheduledCount}
            </div>
            <div className="text-sm font-medium text-blue-700">Scheduled</div>
          </div>
        </div>

        {isAdding && (
          <div className="space-y-4 p-4 border rounded-lg mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Recall Title *</Label>
                <Input
                  value={newRecall.title}
                  onChange={(e) =>
                    setNewRecall((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Enter recall title"
                />
              </div>
              <div>
                <Label>Type</Label>
                <select
                  value={newRecall.type}
                  onChange={(e) =>
                    setNewRecall((prev) => ({ ...prev, type: e.target.value }))
                  }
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
                  onChange={(e) =>
                    setNewRecall((prev) => ({
                      ...prev,
                      dueDate: e.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <Label>Priority</Label>
                <select
                  value={newRecall.priority}
                  onChange={(e) =>
                    setNewRecall((prev) => ({
                      ...prev,
                      priority: e.target.value,
                    }))
                  }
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
                onChange={(e) =>
                  setNewRecall((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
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
                <div
                  key={recall.recallId}
                  className="border rounded-lg p-4 hover:bg-muted/50"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-start gap-3">
                      <div className="flex items-center gap-2">
                        {getRecallIcon(recall.type)}
                        <div
                          className={`w-3 h-3 rounded-full ${getPriorityColor(
                            recall.priority
                          )}`}
                        />
                      </div>
                      <div>
                        <h4 className="font-medium">{recall.title}</h4>
                        <p className="text-sm text-muted-foreground capitalize">
                          {recall.type} • Due:{" "}
                          {new Date(recall.dueDate).toLocaleDateString()}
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
                        <Button variant="ghost" size="sm" title="Edit Recall">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {recall.description && (
                    <p className="text-sm text-muted-foreground mb-3">
                      {recall.description}
                    </p>
                  )}

                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <div className="flex gap-4">
                      <span>
                        Created:{" "}
                        {new Date(recall.createdAt).toLocaleDateString()}
                      </span>
                      {recall.lastNotified && (
                        <span>
                          Last Notified:{" "}
                          {new Date(recall.lastNotified).toLocaleDateString()}
                        </span>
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
                  {searchTerm || statusFilter !== "all"
                    ? "No recalls match your search criteria"
                    : "No recalls found"}
                </p>
                <p className="text-xs">
                  {!searchTerm &&
                    statusFilter === "all" &&
                    "Click &quot;Add Recall&quot; to create reminders"}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </ModernSectionCard>
  );
}
