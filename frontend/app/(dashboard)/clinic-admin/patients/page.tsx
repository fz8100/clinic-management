"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useGetPatientsQuery, useDeletePatientMutation } from "@/store/api/patientsApi";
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
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Mail,
  Phone,
  Calendar,
  Activity,
  FileText,
  Heart,
  Eye,
  Edit,
  Trash2,
  UserCheck,
  MessageSquare,
  CalendarPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/useToast";

export default function PatientsManagement() {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);

  const [deletePatient] = useDeletePatientMutation();

  const {
    data: patientsData,
    isLoading,
    error,
  } = useGetPatientsQuery({ clinicId: clinicId || "" }, { skip: !clinicId });

  // Redirect if not authorized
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

  const patients = patientsData?.patients || [];
  const filteredPatients = patients.filter(
    (patient) =>
      patient.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.phoneNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Action Handlers
  const handleViewPatient = (patient: any) => {
    setSelectedPatient(patient);
    setShowViewDialog(true);
  };

  const handleEditPatient = (patient: any) => {
    router.push(`/clinic-admin/patients/edit/${patient.patientId}`);
  };

  const handleScheduleAppointment = (patient: any) => {
    router.push(
      `/clinic-admin/appointments/new?patientId=${patient.patientId}`
    );
  };

  const handleSendMessage = (patient: any) => {
    // Redirect to patient details with communications section
    router.push(`/clinic-admin/patients/details/${patient.patientId}?section=communications`);
  };


  const handleViewAppointmentHistory = (patient: any) => {
    router.push(`/clinic-admin/patients/appointments/${patient.patientId}`);
  };

  const handleGenerateReport = async (patient: any) => {
    toast.info("Generating patient report...");
    try {
      // Create PDF report content
      const reportData = {
        patient: {
          name: `${patient.firstName} ${patient.lastName}`,
          id: patient.patientId,
          email: patient.email,
          phone: patient.phoneNumber,
          dateOfBirth: patient.dateOfBirth,
          gender: patient.gender,
          bloodType: patient.bloodType || 'Unknown',
          address: patient.address,
          emergencyContact: patient.emergencyContact,
          emergencyPhone: patient.emergencyPhone,
          medicalHistory: patient.medicalHistory,
          allergies: patient.allergies,
          status: patient.status,
          createdAt: patient.createdAt,
          updatedAt: patient.updatedAt
        },
        generatedAt: new Date().toISOString(),
        generatedBy: user?.firstName + ' ' + user?.lastName,
        clinicName: "ClinicCare Management System"
      };

      // Generate and download PDF
      await generatePatientReport(reportData);
      toast.success("Patient report generated successfully");
    } catch (error) {
      toast.error("Failed to generate patient report");
    }
  };

  const generatePatientReport = async (data: any) => {
    // Create HTML content for PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Patient Report - ${data.patient.name}</title>
        <style>
          body { font-family: 'Poppins', sans-serif; margin: 40px; line-height: 1.6; color: #333; }
          .header { text-align: center; border-bottom: 3px solid #06b6d4; padding-bottom: 20px; margin-bottom: 30px; }
          .clinic-name { color: #06b6d4; font-size: 24px; font-weight: bold; margin-bottom: 5px; }
          .report-title { font-size: 20px; margin: 10px 0; }
          .patient-info { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
          .section { margin-bottom: 25px; }
          .section-title { font-size: 16px; font-weight: bold; color: #06b6d4; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px; margin-bottom: 15px; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px; }
          .info-item { margin-bottom: 10px; }
          .label { font-weight: bold; color: #4a5568; }
          .value { margin-left: 10px; }
          .medical-section { background: #fff8dc; padding: 15px; border-left: 4px solid #f59e0b; border-radius: 4px; }
          .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #6b7280; text-align: center; }
          .emergency { background: #fef2f2; border: 1px solid #fca5a5; padding: 15px; border-radius: 8px; }
          @media print { body { margin: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="clinic-name">${data.clinicName}</div>
          <div class="report-title">PATIENT MEDICAL REPORT</div>
          <div style="font-size: 12px; color: #6b7280;">
            Generated on ${new Date(data.generatedAt).toLocaleDateString()} by ${data.generatedBy}
          </div>
        </div>

        <div class="patient-info">
          <h2 style="margin-top: 0; color: #1f2937;">Patient Information</h2>
          <div class="info-grid">
            <div class="info-item">
              <span class="label">Full Name:</span>
              <span class="value">${data.patient.name}</span>
            </div>
            <div class="info-item">
              <span class="label">Patient ID:</span>
              <span class="value">${data.patient.id.slice(0, 8)}</span>
            </div>
            <div class="info-item">
              <span class="label">Date of Birth:</span>
              <span class="value">${data.patient.dateOfBirth ? new Date(data.patient.dateOfBirth).toLocaleDateString() : 'Not provided'}</span>
            </div>
            <div class="info-item">
              <span class="label">Gender:</span>
              <span class="value">${data.patient.gender || 'Not specified'}</span>
            </div>
            <div class="info-item">
              <span class="label">Blood Type:</span>
              <span class="value" style="font-weight: bold; color: #dc2626;">${data.patient.bloodType}</span>
            </div>
            <div class="info-item">
              <span class="label">Status:</span>
              <span class="value" style="text-transform: capitalize; ${data.patient.status === 'active' ? 'color: #059669;' : 'color: #dc2626;'}">${data.patient.status}</span>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Contact Information</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="label">Email:</span>
              <span class="value">${data.patient.email || 'Not provided'}</span>
            </div>
            <div class="info-item">
              <span class="label">Phone:</span>
              <span class="value">${data.patient.phone || 'Not provided'}</span>
            </div>
          </div>
          <div class="info-item">
            <span class="label">Address:</span>
            <span class="value">${data.patient.address || 'Not provided'}</span>
          </div>
        </div>

        ${data.patient.emergencyContact || data.patient.emergencyPhone ? `
        <div class="section">
          <div class="section-title">Emergency Contact</div>
          <div class="emergency">
            <div class="info-grid">
              <div class="info-item">
                <span class="label">Contact Name:</span>
                <span class="value">${data.patient.emergencyContact || 'Not provided'}</span>
              </div>
              <div class="info-item">
                <span class="label">Contact Phone:</span>
                <span class="value">${data.patient.emergencyPhone || 'Not provided'}</span>
              </div>
            </div>
          </div>
        </div>
        ` : ''}

        <div class="section">
          <div class="section-title">Medical Information</div>
          <div class="medical-section">
            <div class="info-item" style="margin-bottom: 15px;">
              <span class="label">Medical History:</span>
              <div style="margin-top: 5px; padding: 10px; background: white; border-radius: 4px;">
                ${data.patient.medicalHistory || 'No medical history recorded'}
              </div>
            </div>
            <div class="info-item">
              <span class="label">Known Allergies:</span>
              <div style="margin-top: 5px; padding: 10px; background: white; border-radius: 4px; ${data.patient.allergies ? 'color: #dc2626; font-weight: bold;' : ''}">
                ${data.patient.allergies || 'No known allergies'}
              </div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Account Information</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="label">Registration Date:</span>
              <span class="value">${new Date(data.patient.createdAt).toLocaleDateString()}</span>
            </div>
            <div class="info-item">
              <span class="label">Last Updated:</span>
              <span class="value">${new Date(data.patient.updatedAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div class="footer">
          <p><strong>Confidential Medical Information</strong></p>
          <p>This report contains confidential patient information protected by HIPAA regulations.</p>
          <p>Generated by ${data.clinicName} on ${new Date(data.generatedAt).toLocaleString()}</p>
        </div>
      </body>
      </html>
    `;

    // Create and download PDF
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      
      // Wait for content to load then print
      printWindow.onload = () => {
        printWindow.print();
        setTimeout(() => printWindow.close(), 1000);
      };
    } else {
      throw new Error('Unable to open print window');
    }
  };

  const handleArchivePatient = async (patient: any) => {
    if (
      confirm(
        `Are you sure you want to archive ${patient.firstName} ${patient.lastName}? This action can be undone later.`
      )
    ) {
      try {
        await deletePatient({ 
          patientId: patient.patientId, 
          clinicId: clinicId || '' 
        }).unwrap();
        
        toast.success(
          `${patient.firstName} ${patient.lastName} has been archived`
        );
      } catch (error: any) {
        console.error('Archive patient error:', error);
        toast.error(error.data?.error || "Failed to archive patient");
      }
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge variant="default" className="bg-success-100 text-success-700">
            Active
          </Badge>
        );
      case "inactive":
        return <Badge variant="secondary">Inactive</Badge>;
      case "critical":
        return <Badge variant="destructive">Critical</Badge>;
      default:
        return <Badge variant="outline">Active</Badge>;
    }
  };

  const calculateAge = (dateOfBirth: string) => {
    if (!dateOfBirth) return "Unknown";
    
    try {
      const today = new Date();
      const birthDate = new Date(dateOfBirth);
      
      // Check if the birthDate is valid
      if (isNaN(birthDate.getTime())) {
        return "Unknown";
      }
      
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
      ) {
        age--;
      }
      
      // Ensure age is positive and reasonable
      if (age < 0 || age > 150) {
        return "Unknown";
      }
      
      return age;
    } catch (error) {
      return "Unknown";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Activity className="mx-auto h-8 w-8 text-muted-foreground animate-spin" />
          <p className="mt-2 text-sm text-muted-foreground">
            Loading patients...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Patient Management
          </h1>
          <p className="text-muted-foreground">
            Manage patient records, appointments, and medical history.
          </p>
        </div>
        <Button onClick={() => router.push("/clinic-admin/patients/new")}>
          <Plus className="mr-2 h-4 w-4" />
          Add New Patient
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Patients
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{patients.length}</div>
            <p className="text-xs text-muted-foreground">Registered patients</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              New This Month
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {
                patients.filter((p) => {
                  const createdDate = new Date(p.createdAt);
                  const currentMonth = new Date();
                  return (
                    createdDate.getMonth() === currentMonth.getMonth() &&
                    createdDate.getFullYear() === currentMonth.getFullYear()
                  );
                }).length
              }
            </div>
            <p className="text-xs text-muted-foreground">
              Recent registrations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Critical Cases
            </CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {patients.filter((p) => p.status === "critical").length}
            </div>
            <p className="text-xs text-muted-foreground">Require attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Age</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {patients.length > 0
                ? Math.round(
                    patients.reduce(
                      (sum, p) => sum + calculateAge(p.dateOfBirth),
                      0
                    ) / patients.length
                  )
                : 0}
            </div>
            <p className="text-xs text-muted-foreground">Years old</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search patients by name, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline">
          <Filter className="mr-2 h-4 w-4" />
          Filter
        </Button>
      </div>

      {/* Patients Table */}
      <Card>
        <CardHeader>
          <CardTitle>Patient Records</CardTitle>
          <CardDescription>
            A comprehensive list of all registered patients with their basic
            information and status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Age/Gender</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Blood Type</TableHead>
                <TableHead>Last Visit</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPatients.map((patient) => (
                <TableRow key={patient.patientId}>
                  <TableCell>
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-medical-500 rounded-full flex items-center justify-center">
                        <span className="text-xs font-medium text-white">
                          {patient.firstName.charAt(0)}
                          {patient.lastName.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <div className="font-medium">
                          {patient.firstName} {patient.lastName}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          ID: {patient.patientId.slice(0, 8)}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">
                        {calculateAge(patient.dateOfBirth)} years
                      </div>
                      <div className="text-sm text-muted-foreground capitalize">
                        {patient.gender}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-3 w-3" />
                        <span className="truncate">{patient.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        <span>{patient.phoneNumber}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">
                      {patient.bloodType || "Unknown"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {new Date(patient.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(patient.status || "active")}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem
                          onClick={() => router.push(`/clinic-admin/patients/details/${patient.patientId}`)}
                        >
                          <UserCheck className="mr-2 h-4 w-4" />
                          View Patient Details
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleViewPatient(patient)}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          View Profile
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => router.push(`/clinic-admin/patients/details/${patient.patientId}?section=medical-history`)}
                        >
                          <FileText className="mr-2 h-4 w-4" />
                          Medical History
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleScheduleAppointment(patient)}
                        >
                          <CalendarPlus className="mr-2 h-4 w-4" />
                          Schedule Appointment
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleSendMessage(patient)}
                        >
                          <MessageSquare className="mr-2 h-4 w-4" />
                          Send Message
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => router.push(`/clinic-admin/patients/edit/${patient.patientId}`)}
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Patient Info
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => router.push(`/clinic-admin/patients/appointments/${patient.patientId}`)}
                        >
                          <Calendar className="mr-2 h-4 w-4" />
                          Appointment History
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleGenerateReport(patient)}
                        >
                          <FileText className="mr-2 h-4 w-4" />
                          Generate Report
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => handleArchivePatient(patient)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Archive Patient
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredPatients.length === 0 && (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-sm font-medium text-foreground">
                No patients found
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {searchTerm
                  ? "Try adjusting your search terms."
                  : "Get started by adding your first patient."}
              </p>
              {!searchTerm && (
                <Button
                  className="mt-4"
                  onClick={() => router.push("/clinic-admin/patients/new")}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add New Patient
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      {/* View Patient Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Patient Profile</DialogTitle>
            <DialogDescription>
              Complete patient information and medical history.
            </DialogDescription>
          </DialogHeader>
          {selectedPatient && (
            <div className="space-y-6">
              {/* Patient Header */}
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-medical-500 rounded-full flex items-center justify-center">
                  <span className="text-2xl font-medium text-white">
                    {selectedPatient.firstName.charAt(0)}
                    {selectedPatient.lastName.charAt(0)}
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold">
                    {selectedPatient.firstName} {selectedPatient.lastName}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {calculateAge(selectedPatient.dateOfBirth)} years old •{" "}
                    {selectedPatient.gender
                      ? selectedPatient.gender.charAt(0).toUpperCase() +
                        selectedPatient.gender.slice(1)
                      : "Unknown gender"}
                  </p>
                  <div className="mt-1">
                    {getStatusBadge(selectedPatient.status || "active")}
                  </div>
                </div>
              </div>

              {/* Patient Details Grid */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Contact Information
                    </Label>
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span>{selectedPatient.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{selectedPatient.phoneNumber}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Address
                    </Label>
                    <p className="text-sm mt-1">
                      {selectedPatient.address || "Not provided"}
                    </p>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Emergency Contact
                    </Label>
                    <div className="mt-1 text-sm">
                      {selectedPatient.emergencyContact ? (
                        <div className="space-y-1">
                          <div>{selectedPatient.emergencyContact}</div>
                          <div className="text-muted-foreground">
                            {selectedPatient.emergencyPhone}
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Medical History
                    </Label>
                    <div className="mt-1 text-sm max-h-24 overflow-y-auto">
                      {selectedPatient.medicalHistory || (
                        <span className="text-muted-foreground">
                          No medical history recorded
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Known Allergies
                    </Label>
                    <div className="mt-1 text-sm">
                      {selectedPatient.allergies || (
                        <span className="text-muted-foreground">
                          No known allergies
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Registration Date
                    </Label>
                    <p className="text-sm mt-1">
                      {new Date(selectedPatient.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex space-x-2 pt-4 border-t">
                <Button
                  size="sm"
                  onClick={() => {
                    setShowViewDialog(false);
                    handleScheduleAppointment(selectedPatient);
                  }}
                >
                  <CalendarPlus className="mr-2 h-4 w-4" />
                  Schedule Appointment
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowViewDialog(false);
                    router.push(`/clinic-admin/patients/details/${selectedPatient.patientId}?section=medical-history`);
                  }}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Medical Records
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowViewDialog(false);
                    handleEditPatient(selectedPatient);
                  }}
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Details
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
