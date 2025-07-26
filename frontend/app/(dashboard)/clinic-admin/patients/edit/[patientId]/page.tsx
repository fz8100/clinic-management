"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectCurrentUser, selectUserClinic } from "@/store/slices/authSlice";
import { useGetPatientByIdQuery, useUpdatePatientMutation } from "@/store/api/patientsApi";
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
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/useToast";
import { Separator } from "@/components/ui/separator";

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
  const [generatedCredentials, setGeneratedCredentials] = useState<GeneratedCredentials | null>(null);
  const [isGeneratingCredentials, setIsGeneratingCredentials] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Queries and mutations
  const { data: patientData, isLoading: isLoadingPatient } = useGetPatientByIdQuery(
    patientId,
    { skip: !patientId }
  );
  
  const [updatePatient, { isLoading: isUpdating }] = useUpdatePatientMutation();

  // Form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    setValue,
    watch,
    reset
  } = useForm<PatientFormData>();

  const patient = patientData?.patient;

  // Authorization check
  if (!["clinic_admin", "super_admin"].includes(userRole || "")) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">Access Denied</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don't have permission to edit patients.
          </p>
        </div>
      </div>
    );
  }

  // Initialize form when patient data loads
  useEffect(() => {
    if (patient) {
      const formData: PatientFormData = {
        firstName: patient.firstName || "",
        lastName: patient.lastName || "",
        email: patient.email || "",
        phoneNumber: patient.phoneNumber || "",
        dateOfBirth: patient.dateOfBirth || "",
        gender: patient.gender || "",
        bloodType: patient.bloodType || "",
        address: patient.address || "",
        emergencyContact: patient.emergencyContact || "",
        emergencyPhone: patient.emergencyPhone || "",
        medicalHistory: patient.medicalHistory || "",
        allergies: patient.allergies || "",
        status: patient.status || "active",
      };
      reset(formData);
    }
  }, [patient, reset]);

  const generateCredentials = async () => {
    setIsGeneratingCredentials(true);
    try {
      // Simulate API call to generate credentials
      await new Promise(resolve => setTimeout(resolve, 1000));
      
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
    const cleanFirst = firstName.toLowerCase().replace(/[^a-z]/g, '');
    const cleanLast = lastName.toLowerCase().replace(/[^a-z]/g, '');
    const randomNum = Math.floor(Math.random() * 1000);
    return `${cleanFirst}.${cleanLast}${randomNum}`;
  };

  const generatePassword = (): string => {
    const length = 12;
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*";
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

  const onSubmit = async (data: PatientFormData) => {
    try {
      await updatePatient({
        patientId,
        data: {
          ...data,
          // Include generated credentials if they exist
          ...(generatedCredentials && {
            generateCredentials: true,
            credentials: generatedCredentials
          })
        }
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
          <Activity className="mx-auto h-8 w-8 text-muted-foreground animate-spin" />
          <p className="mt-2 text-sm text-muted-foreground">Loading patient...</p>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">Patient Not Found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The patient you're trying to edit doesn't exist or you don't have permission.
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
    <div className="h-full space-y-6 p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          onClick={() => router.push("/clinic-admin/patients")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Patients
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Edit Patient</h1>
          <p className="text-muted-foreground">
            Update patient information and manage account access
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Patient Overview */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Patient Overview</CardTitle>
                <CardDescription>Current patient information</CardDescription>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="outline">
                  ID: {patient.patientId.slice(0, 8)}
                </Badge>
                <Badge 
                  variant={patient.status === 'active' ? 'default' : 'secondary'}
                  className={patient.status === 'active' ? 'bg-green-100 text-green-700' : ''}
                >
                  {patient.status}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-medical-500 rounded-full flex items-center justify-center">
                <span className="text-xl font-medium text-white">
                  {patient.firstName?.charAt(0)}{patient.lastName?.charAt(0)}
                </span>
              </div>
              <div>
                <h3 className="text-lg font-semibold">
                  {patient.firstName} {patient.lastName}
                </h3>
                <p className="text-muted-foreground">
                  {calculateAge(patient.dateOfBirth)} years old • {patient.gender || "Gender not specified"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Registered: {new Date(patient.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Patient demographic and contact details</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    {...register("firstName", { 
                      required: "First name is required",
                      minLength: { value: 1, message: "First name cannot be empty" }
                    })}
                    error={errors.firstName?.message}
                  />
                </div>

                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    {...register("lastName", { 
                      required: "Last name is required",
                      minLength: { value: 1, message: "Last name cannot be empty" }
                    })}
                    error={errors.lastName?.message}
                  />
                </div>

                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    {...register("email", {
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: "Invalid email format"
                      }
                    })}
                    error={errors.email?.message}
                  />
                </div>

                <div>
                  <Label htmlFor="phoneNumber">Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    type="tel"
                    {...register("phoneNumber")}
                    error={errors.phoneNumber?.message}
                  />
                </div>

                <div>
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    {...register("dateOfBirth")}
                    error={errors.dateOfBirth?.message}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="gender">Gender</Label>
                  <Select
                    value={watch("gender")}
                    onValueChange={(value) => setValue("gender", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="not_specified">Not specified</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="bloodType">Blood Type</Label>
                  <Select
                    value={watch("bloodType")}
                    onValueChange={(value) => setValue("bloodType", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select blood type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unknown">Unknown</SelectItem>
                      <SelectItem value="A+">A+</SelectItem>
                      <SelectItem value="A-">A-</SelectItem>
                      <SelectItem value="B+">B+</SelectItem>
                      <SelectItem value="B-">B-</SelectItem>
                      <SelectItem value="AB+">AB+</SelectItem>
                      <SelectItem value="AB-">AB-</SelectItem>
                      <SelectItem value="O+">O+</SelectItem>
                      <SelectItem value="O-">O-</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={watch("status")}
                    onValueChange={(value) => setValue("status", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="address">Address</Label>
                  <Textarea
                    id="address"
                    {...register("address")}
                    rows={3}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Emergency Contact */}
        <Card>
          <CardHeader>
            <CardTitle>Emergency Contact</CardTitle>
            <CardDescription>Primary emergency contact information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="emergencyContact">Emergency Contact Name</Label>
                <Input
                  id="emergencyContact"
                  {...register("emergencyContact")}
                />
              </div>
              <div>
                <Label htmlFor="emergencyPhone">Emergency Contact Phone</Label>
                <Input
                  id="emergencyPhone"
                  type="tel"
                  {...register("emergencyPhone")}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Medical Information */}
        <Card>
          <CardHeader>
            <CardTitle>Medical Information</CardTitle>
            <CardDescription>Patient medical history and conditions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="medicalHistory">Medical History</Label>
                <Textarea
                  id="medicalHistory"
                  {...register("medicalHistory")}
                  rows={4}
                  placeholder="Enter patient's medical history, conditions, surgeries, etc."
                />
              </div>
              <div>
                <Label htmlFor="allergies">Known Allergies</Label>
                <Textarea
                  id="allergies"
                  {...register("allergies")}
                  rows={2}
                  placeholder="Enter known allergies, drug reactions, etc."
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account Access */}
        <Card>
          <CardHeader>
            <CardTitle>Patient Portal Access</CardTitle>
            <CardDescription>Generate login credentials for patient portal access</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {!generatedCredentials ? (
                <div className="text-center py-6">
                  <UserPlus className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-2 text-sm font-medium text-foreground">No Credentials Generated</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Generate login credentials to give this patient access to the patient portal
                  </p>
                  <Button
                    type="button"
                    className="mt-4"
                    onClick={generateCredentials}
                    disabled={isGeneratingCredentials || !watch("email")}
                  >
                    {isGeneratingCredentials ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="mr-2 h-4 w-4" />
                    )}
                    Generate Credentials
                  </Button>
                  {!watch("email") && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Email address is required to generate credentials
                    </p>
                  )}
                </div>
              ) : (
                <div className="bg-muted/50 p-4 rounded-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-foreground">Generated Credentials</h4>
                    <Badge variant="outline" className="bg-green-100 text-green-700">
                      Ready
                    </Badge>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm">Username</Label>
                      <div className="flex items-center space-x-2">
                        <Input
                          value={generatedCredentials.username}
                          readOnly
                          className="bg-background"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => copyToClipboard(generatedCredentials.username, "Username")}
                        >
                          {copiedField === "Username" ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm">Temporary Password</Label>
                      <div className="flex items-center space-x-2">
                        <div className="relative flex-1">
                          <Input
                            type={showPassword ? "text" : "password"}
                            value={generatedCredentials.password}
                            readOnly
                            className="bg-background pr-10"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3"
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
                          onClick={() => copyToClipboard(generatedCredentials.password, "Password")}
                        >
                          {copiedField === "Password" ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground">
                        Patient will be required to change password on first login
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setGeneratedCredentials(null)}
                      >
                        Clear
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-6 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/clinic-admin/patients")}
          >
            Cancel
          </Button>
          
          <div className="flex items-center space-x-3">
            {isDirty && (
              <span className="text-sm text-muted-foreground">
                You have unsaved changes
              </span>
            )}
            <Button
              type="submit"
              disabled={isUpdating || !isDirty}
            >
              {isUpdating ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Update Patient
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}