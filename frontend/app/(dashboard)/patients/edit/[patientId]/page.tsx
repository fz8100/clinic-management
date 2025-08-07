"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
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
import { useForm } from "react-hook-form";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  ArrowLeft,
  Save,
  UserPlus,
  Eye,
  EyeOff,
  RefreshCw,
  Copy,
  Check,
  Activity,
  AlertTriangle,
  AlertCircle,
  User,
  Shield,
  Heart,
  Mail,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/useToast";
import { Separator } from "@/components/ui/separator";
import PatientImageUpload from "@/components/PatientImageUpload";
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

interface PatientFormData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  bloodType: string;
  address: string;
  emergencyContact: string;
  emergencyPhone: string;
  medicalHistory: string;
  allergies: string;
  status: string;
}

interface GeneratedCredentials {
  username: string;
  password: string;
}

export default function EditPatientPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();

  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);

  const patientId = params.patientId as string;
  const [showPassword, setShowPassword] = useState(false);
  const [generatedCredentials, setGeneratedCredentials] =
    useState<GeneratedCredentials | null>(null);
  const [isGeneratingCredentials, setIsGeneratingCredentials] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState<string>('');

  // Queries and mutations
  const { data: patientData, isLoading: isLoadingPatient } =
    useGetPatientByIdQuery(patientId, { skip: !patientId });

  const [updatePatient, { isLoading: isUpdating }] = useUpdatePatientMutation();

  // Form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    setValue,
    watch,
    reset,
  } = useForm<PatientFormData>();

  const patient = patientData?.patient;

  // Initialize form when patient data loads
  useEffect(() => {
    if (patient) {
      // Ensure proper mapping of values to match SelectItem values
      const formData: PatientFormData = {
        firstName: patient.firstName || "",
        lastName: patient.lastName || "",
        email: patient.email || "",
        phoneNumber: patient.phoneNumber || "",
        dateOfBirth: patient.dateOfBirth || "",
        gender: patient.gender || "not_specified", // Default to "not_specified" instead of empty string
        bloodType: patient.bloodType || "unknown", // Default to "unknown" instead of empty string
        address: patient.address || "",
        emergencyContact: patient.emergencyContact || "",
        emergencyPhone: patient.emergencyPhone || "",
        medicalHistory: patient.medicalHistory || "",
        allergies: patient.allergies || "",
        status: patient.status || "active",
      };
      reset(formData);
      
      // Force update the select values to ensure they are properly set
      setTimeout(() => {
        setValue("gender", formData.gender);
        setValue("bloodType", formData.bloodType);
        setValue("status", formData.status);
      }, 0);
    }
  }, [patient, reset, setValue]);

  // Authorization check
  if (!["clinic_admin", "super_admin"].includes(userRole || "")) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to edit patients.
          </p>
        </div>
      </div>
    );
  }


  const generateCredentials = async () => {
    setIsGeneratingCredentials(true);
    try {
      // Simulate API call to generate credentials
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const username = generateUsername(watch("firstName"), watch("lastName"));
      const password = generatePassword();

      setGeneratedCredentials({ username, password });
      toast.success("Credentials generated successfully");
    } catch (error) {
      toast.error("Failed to generate credentials");
    } finally {
      setIsGeneratingCredentials(false);
    }
  };

  const generateUsername = (firstName: string, lastName: string): string => {
    const cleanFirst = firstName.toLowerCase().replace(/[^a-z]/g, "");
    const cleanLast = lastName.toLowerCase().replace(/[^a-z]/g, "");
    const randomNum = Math.floor(Math.random() * 1000);
    return `${cleanFirst}.${cleanLast}${randomNum}`;
  };

  const generatePassword = (): string => {
    const length = 12;
    const charset =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*";
    let password = "";
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(`${field} copied to clipboard`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      toast.error("Failed to copy to clipboard");
    }
  };

  const handleImageUploaded = (imageUrl: string) => {
    setCurrentImageUrl(imageUrl);
    toast.success('Patient photo updated successfully');
  };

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

  const onSubmit = async (data: PatientFormData) => {
    try {
      await updatePatient({
        patientId,
        data: {
          ...data,
          // Ensure gender is properly typed
          gender: data.gender as "male" | "female" | "other" | undefined,
          // Ensure status is properly typed
          status: data.status as "active" | "inactive" | undefined,
          // Include generated credentials if they exist
          ...(generatedCredentials && {
            generateCredentials: true,
            credentials: generatedCredentials,
          }),
        },
      }).unwrap();

      toast.success("Patient updated successfully");
      router.push("/clinic-admin/patients");
    } catch (error: any) {
      toast.error(error.data?.error || "Failed to update patient");
    }
  };

  if (isLoadingPatient) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
            <Activity className="h-8 w-8 animate-spin text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Loading Patient Information
          </h3>
          <p className="text-sm text-gray-600">
            Please wait while we fetch the patient&apos;s data...
          </p>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Patient Not Found
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The patient you&apos;re trying to edit doesn&apos;t exist or you don&apos;t have
            permission.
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
    <div className="h-full space-y-6 p-4 md:p-6 max-w-6xl mx-auto">
      {/* Modern Header */}
      <ModernPageHeader
        title={`Edit Patient: ${patient.firstName} ${patient.lastName}`}
        description="Update patient information, medical records, and manage portal access credentials"
        icon={UserPlus}
        variant="primary"
        breadcrumb={[
          { label: "Patient Management", href: "/clinic-admin/patients" },
          { label: "Edit Patient" },
        ]}
        actions={
          <Button
            variant="outline"
            onClick={() => router.push("/clinic-admin/patients")}
            className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Patients
          </Button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Modern Patient Overview */}
        <ModernSectionCard
          title="Patient Overview"
          description="Current patient information and account status"
          icon={Users}
          actions={
            <div className="flex items-center space-x-2">
              <Badge
                variant="outline"
                className="bg-gray-100 text-gray-800 font-mono"
              >
                ID: {patient.patientId.slice(0, 8)}
              </Badge>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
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
                  className={`w-2 h-2 rounded-full mr-2 ${getColorScheme(
                    getStatusColor(patient.status || "active") as any
                  )
                    .bg.replace("bg-", "bg-")
                    .replace("-50", "-500")}`}
                ></div>
                {(patient.status || "active").charAt(0).toUpperCase() +
                  (patient.status || "active").slice(1)}
              </span>
            </div>
          }
        >
          <div className="p-6">
            <div className="flex items-center space-x-6">
              <div className="flex-shrink-0">
                <PatientImageUpload
                  patientId={patientId}
                  currentImageUrl={currentImageUrl}
                  onImageUploaded={handleImageUploaded}
                  maxSizeMB={5}
                  label=""
                  className="flex flex-col items-center"
                />
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {patient.firstName} {patient.lastName}
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                      🎂 {calculateAge(patient.dateOfBirth)} years old
                    </span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800 capitalize">
                      👤 {patient.gender || "Gender not specified"}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 font-medium">
                    📅 Registered:{" "}
                    {new Date(patient.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </ModernSectionCard>

        {/* Modern Basic Information */}
        <ModernSectionCard
          title="Basic Information"
          description="Patient demographic and contact details for identification and communication"
          icon={User}
        >
          <div className="p-6 space-y-6">
            <ModernFormSection title="Personal Details" icon={User}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label
                      htmlFor="firstName"
                      className="text-sm font-medium text-gray-700"
                    >
                      First Name *
                    </Label>
                    <Input
                      id="firstName"
                      {...register("firstName", {
                        required: "First name is required",
                        minLength: {
                          value: 1,
                          message: "First name cannot be empty",
                        },
                      })}
                      className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                      error={errors.firstName?.message}
                    />
                  </div>

                  <div>
                    <Label
                      htmlFor="lastName"
                      className="text-sm font-medium text-gray-700"
                    >
                      Last Name *
                    </Label>
                    <Input
                      id="lastName"
                      {...register("lastName", {
                        required: "Last name is required",
                        minLength: {
                          value: 1,
                          message: "Last name cannot be empty",
                        },
                      })}
                      className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                      error={errors.lastName?.message}
                    />
                  </div>

                  <div>
                    <Label
                      htmlFor="email"
                      className="text-sm font-medium text-gray-700"
                    >
                      Email Address
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      {...register("email", {
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: "Invalid email format",
                        },
                      })}
                      className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                      error={errors.email?.message}
                    />
                  </div>

                  <div>
                    <Label
                      htmlFor="phoneNumber"
                      className="text-sm font-medium text-gray-700"
                    >
                      Phone Number
                    </Label>
                    <Input
                      id="phoneNumber"
                      type="tel"
                      {...register("phoneNumber")}
                      className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                      error={errors.phoneNumber?.message}
                    />
                  </div>

                  <div>
                    <Label
                      htmlFor="dateOfBirth"
                      className="text-sm font-medium text-gray-700"
                    >
                      Date of Birth
                    </Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      {...register("dateOfBirth")}
                      className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                      error={errors.dateOfBirth?.message}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label
                      htmlFor="gender"
                      className="text-sm font-medium text-gray-700"
                    >
                      Gender
                    </Label>
                    <Select
                      value={watch("gender")}
                      onValueChange={(value) => setValue("gender", value)}
                    >
                      <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="not_specified">
                          📝 Not specified
                        </SelectItem>
                        <SelectItem value="male">👨 Male</SelectItem>
                        <SelectItem value="female">👩 Female</SelectItem>
                        <SelectItem value="other">📋 Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label
                      htmlFor="bloodType"
                      className="text-sm font-medium text-gray-700"
                    >
                      Blood Type
                    </Label>
                    <Select
                      value={watch("bloodType")}
                      onValueChange={(value) => setValue("bloodType", value)}
                    >
                      <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                        <SelectValue placeholder="Select blood type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unknown">❓ Unknown</SelectItem>
                        <SelectItem value="A+">🩸 A+</SelectItem>
                        <SelectItem value="A-">🩸 A-</SelectItem>
                        <SelectItem value="B+">🩸 B+</SelectItem>
                        <SelectItem value="B-">🩸 B-</SelectItem>
                        <SelectItem value="AB+">🩸 AB+</SelectItem>
                        <SelectItem value="AB-">🩸 AB-</SelectItem>
                        <SelectItem value="O+">🩸 O+</SelectItem>
                        <SelectItem value="O-">🩸 O-</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label
                      htmlFor="status"
                      className="text-sm font-medium text-gray-700"
                    >
                      Account Status
                    </Label>
                    <Select
                      value={watch("status")}
                      onValueChange={(value) => setValue("status", value)}
                    >
                      <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">✅ Active</SelectItem>
                        <SelectItem value="inactive">⏸️ Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label
                      htmlFor="address"
                      className="text-sm font-medium text-gray-700"
                    >
                      Home Address
                    </Label>
                    <Textarea
                      id="address"
                      {...register("address")}
                      rows={3}
                      className="border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none"
                      placeholder="Street address, city, state, zip code"
                    />
                  </div>
                </div>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Emergency Contact */}
        <ModernSectionCard
          title="Emergency Contact Information"
          description="Primary emergency contact person for medical emergencies and urgent situations"
          icon={Shield}
        >
          <div className="p-6">
            <ModernFormSection title="Emergency Contact Details" icon={Shield}>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <span className="text-sm font-medium text-amber-800">
                    ⚠️ Emergency Contact Information
                  </span>
                </div>
                <p className="text-sm text-amber-700 mt-2">
                  This person will be contacted in case of medical emergencies
                  when the patient cannot be reached.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label
                    htmlFor="emergencyContact"
                    className="text-sm font-medium text-gray-700"
                  >
                    Emergency Contact Name
                  </Label>
                  <Input
                    id="emergencyContact"
                    {...register("emergencyContact")}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    placeholder="Full name of emergency contact"
                  />
                </div>
                <div>
                  <Label
                    htmlFor="emergencyPhone"
                    className="text-sm font-medium text-gray-700"
                  >
                    Emergency Contact Phone
                  </Label>
                  <Input
                    id="emergencyPhone"
                    type="tel"
                    {...register("emergencyPhone")}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Medical Information */}
        <ModernSectionCard
          title="Medical Information"
          description="Patient medical history and allergy information critical for safe healthcare delivery"
          icon={Heart}
        >
          <div className="p-6 space-y-6">
            <ModernFormSection title="Medical History" icon={Heart}>
              <div className="space-y-2">
                <Label
                  htmlFor="medicalHistory"
                  className="text-sm font-medium text-gray-700"
                >
                  Previous Medical History
                </Label>
                <Textarea
                  id="medicalHistory"
                  {...register("medicalHistory")}
                  rows={4}
                  className="border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none"
                  placeholder="Include previous medical conditions, surgeries, hospitalizations, chronic illnesses, medications, or any significant health events..."
                />
                <p className="text-xs text-gray-600">
                  This information helps healthcare providers understand the
                  patient&apos;s medical background
                </p>
              </div>
            </ModernFormSection>

            <ModernFormSection title="Allergy Information" icon={AlertTriangle}>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium text-red-800">
                    ⚠️ Critical Safety Information
                  </span>
                </div>
                <p className="text-sm text-red-700 mt-2">
                  Please update all known allergies to prevent dangerous
                  reactions during treatment.
                </p>
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="allergies"
                  className="text-sm font-medium text-gray-700"
                >
                  Known Allergies
                </Label>
                <Textarea
                  id="allergies"
                  {...register("allergies")}
                  rows={3}
                  className="border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none"
                  placeholder="List all known allergies including: food allergies (nuts, shellfish), medication allergies (penicillin, aspirin), environmental allergies (latex, pollen), and any adverse reactions..."
                />
                <p className="text-xs text-gray-600">
                  If no known allergies, you can leave this field blank
                </p>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Account Access */}
        <ModernSectionCard
          title="Patient Portal Access"
          description="Generate and manage login credentials for patient portal access and account management"
          icon={UserPlus}
        >
          <div className="p-6">
            <div className="space-y-4">
              {!generatedCredentials ? (
                <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
                    <UserPlus className="h-8 w-8 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No Portal Credentials Generated
                  </h3>
                  <p className="text-sm text-gray-600 mb-6 max-w-md mx-auto">
                    Generate secure login credentials to give this patient
                    access to the patient portal for viewing appointments,
                    medical records, and communications.
                  </p>
                  <Button
                    type="button"
                    onClick={generateCredentials}
                    disabled={isGeneratingCredentials || !watch("email")}
                    className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                  >
                    {isGeneratingCredentials ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <UserPlus className="mr-2 h-4 w-4" />
                        Generate Portal Credentials
                      </>
                    )}
                  </Button>
                  {!watch("email") && (
                    <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <p className="text-sm text-amber-800 font-medium">
                        📧 Email address is required to generate credentials
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-bold text-green-900">
                      ✅ Generated Portal Credentials
                    </h4>
                    <Badge
                      variant="outline"
                      className="bg-green-100 text-green-700 border-green-300"
                    >
                      Ready to Use
                    </Badge>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-700">
                        Username
                      </Label>
                      <div className="flex items-center space-x-2 mt-1">
                        <Input
                          value={generatedCredentials.username}
                          readOnly
                          className="bg-white border-2 border-gray-200 font-mono"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            copyToClipboard(
                              generatedCredentials.username,
                              "Username"
                            )
                          }
                          className="h-11 px-4 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
                        >
                          {copiedField === "Username" ? (
                            <Check className="h-4 w-4 text-green-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-gray-700">
                        Temporary Password
                      </Label>
                      <div className="flex items-center space-x-2 mt-1">
                        <div className="relative flex-1">
                          <Input
                            type={showPassword ? "text" : "password"}
                            value={generatedCredentials.password}
                            readOnly
                            className="bg-white border-2 border-gray-200 pr-12 font-mono"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-1 top-1 h-9 w-9 p-0 hover:bg-gray-100 rounded-md"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            copyToClipboard(
                              generatedCredentials.password,
                              "Password"
                            )
                          }
                          className="h-11 px-4 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
                        >
                          {copiedField === "Password" ? (
                            <Check className="h-4 w-4 text-green-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-green-200">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <p className="text-sm text-green-800 font-medium">
                        🔒 Patient will be required to change password on first
                        login
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setGeneratedCredentials(null)}
                        className="h-9 px-4 border-2 border-red-300 hover:border-red-400 bg-white hover:bg-red-50 text-red-700 hover:text-red-800 transition-all duration-200"
                      >
                        Clear Credentials
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </ModernSectionCard>

        {/* Email Notification Note */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-blue-900 mb-1">Patient Portal Access</h4>
              <p className="text-sm text-blue-800">
                An email will be sent to this Patient with a link to set up their access.
              </p>
            </div>
          </div>
        </div>

        {/* Modern Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-200">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/clinic-admin/patients")}
            className="w-full sm:w-auto h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
          >
            Cancel
          </Button>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            {isDirty && (
              <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                <AlertCircle className="h-4 w-4" />
                <span className="font-medium">You have unsaved changes</span>
              </div>
            )}
            <Button
              type="submit"
              disabled={isUpdating || !isDirty}
              className="w-full sm:w-auto h-11 px-8 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUpdating ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Updating Patient...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Update Patient Information
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
