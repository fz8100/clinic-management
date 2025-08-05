"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { usePermissions } from "@/contexts/permissions-context";
import {
  useGetPatientsQuery,
  useDeletePatientMutation,
} from "@/store/api/patientsApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PatientsSkeleton } from "@/components/ui/skeleton-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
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
import {
  ModernPageHeader,
  ModernSectionCard,
  ModernStatsCard,
} from "@/components/ui/modern/ModernComponents";
import {
  designSystem,
  getColorScheme,
  getStatusColor,
} from "@/lib/designSystem";
import PatientImageCell from "@/components/PatientImageCell";

export default function PatientsManagement() {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);
  const { hasAnyRole, canRead, canWrite } = usePermissions();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [sortBy, setSortBy] = useState<"status" | "createdAt" | "firstName" | "lastName">("status");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

  const [deletePatient] = useDeletePatientMutation();

  const {
    data: patientsData,
    isLoading,
    error,
  } = useGetPatientsQuery(
    {
      clinicId: clinicId || "",
      search: searchTerm || undefined,
      sortBy,
      sortOrder,
      limit: 10,
      page: currentPage,
    },
    { skip: !clinicId }
  );

  // Check authorization - user must have admin role OR patients read permission
  const hasAccess = hasAnyRole(["clinic_admin", "super_admin"]) || canRead("patients");
  
  if (!hasAccess) {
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
  const pagination = patientsData?.pagination;

  // Search and Sort Handlers
  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleSort = (field: "status" | "createdAt" | "firstName" | "lastName") => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setCurrentPage(1);
  };

  const getSortIcon = (field: "status" | "createdAt" | "firstName" | "lastName") => {
    if (sortBy !== field) {
      return <ArrowUpDown className="h-4 w-4" />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="h-4 w-4" />
    ) : (
      <ArrowDown className="h-4 w-4" />
    );
  };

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
    router.push(
      `/clinic-admin/patients/details/${patient.patientId}?section=communications`
    );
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
          address: patient.address,
          emergencyContact: patient.emergencyContact,
          emergencyPhone: patient.emergencyPhone,
          medicalHistory: patient.medicalHistory,
          allergies: patient.allergies,
          status: patient.status,
          createdAt: patient.createdAt,
          updatedAt: patient.updatedAt,
        },
        generatedAt: new Date().toISOString(),
        generatedBy: user?.firstName + " " + user?.lastName,
        clinicName: "ClinicCare Management System",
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
            Generated on ${new Date(
              data.generatedAt
            ).toLocaleDateString()} by ${data.generatedBy}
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
              <span class="value">${
                data.patient.dateOfBirth
                  ? new Date(data.patient.dateOfBirth).toLocaleDateString()
                  : "Not provided"
              }</span>
            </div>
            <div class="info-item">
              <span class="label">Gender:</span>
              <span class="value">${
                data.patient.gender || "Not specified"
              }</span>
            </div>
            <div class="info-item">
              <span class="label">Status:</span>
              <span class="value" style="text-transform: capitalize; ${
                data.patient.status === "active"
                  ? "color: #059669;"
                  : "color: #dc2626;"
              }">${data.patient.status}</span>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Contact Information</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="label">Email:</span>
              <span class="value">${data.patient.email || "Not provided"}</span>
            </div>
            <div class="info-item">
              <span class="label">Phone:</span>
              <span class="value">${data.patient.phone || "Not provided"}</span>
            </div>
          </div>
          <div class="info-item">
            <span class="label">Address:</span>
            <span class="value">${data.patient.address || "Not provided"}</span>
          </div>
        </div>

        ${
          data.patient.emergencyContact || data.patient.emergencyPhone
            ? `
        <div class="section">
          <div class="section-title">Emergency Contact</div>
          <div class="emergency">
            <div class="info-grid">
              <div class="info-item">
                <span class="label">Contact Name:</span>
                <span class="value">${
                  data.patient.emergencyContact || "Not provided"
                }</span>
              </div>
              <div class="info-item">
                <span class="label">Contact Phone:</span>
                <span class="value">${
                  data.patient.emergencyPhone || "Not provided"
                }</span>
              </div>
            </div>
          </div>
        </div>
        `
            : ""
        }

        <div class="section">
          <div class="section-title">Medical Information</div>
          <div class="medical-section">
            <div class="info-item" style="margin-bottom: 15px;">
              <span class="label">Medical History:</span>
              <div style="margin-top: 5px; padding: 10px; background: white; border-radius: 4px;">
                ${data.patient.medicalHistory || "No medical history recorded"}
              </div>
            </div>
            <div class="info-item">
              <span class="label">Known Allergies:</span>
              <div style="margin-top: 5px; padding: 10px; background: white; border-radius: 4px; ${
                data.patient.allergies
                  ? "color: #dc2626; font-weight: bold;"
                  : ""
              }">
                ${data.patient.allergies || "No known allergies"}
              </div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Account Information</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="label">Registration Date:</span>
              <span class="value">${new Date(
                data.patient.createdAt
              ).toLocaleDateString()}</span>
            </div>
            <div class="info-item">
              <span class="label">Last Updated:</span>
              <span class="value">${new Date(
                data.patient.updatedAt
              ).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div class="footer">
          <p><strong>Confidential Medical Information</strong></p>
          <p>This report contains confidential patient information protected by HIPAA regulations.</p>
          <p>Generated by ${data.clinicName} on ${new Date(
      data.generatedAt
    ).toLocaleString()}</p>
        </div>
      </body>
      </html>
    `;

    // Create and download PDF
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();

      // Wait for content to load then print
      printWindow.onload = () => {
        printWindow.print();
        setTimeout(() => printWindow.close(), 1000);
      };
    } else {
      throw new Error("Unable to open print window");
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
          clinicId: clinicId || "",
        }).unwrap();

        toast.success(
          `${patient.firstName} ${patient.lastName} has been archived`
        );
      } catch (error: any) {
        console.error("Archive patient error:", error);
        toast.error(error.data?.error || "Failed to archive patient");
      }
    }
  };

  // Removed local getStatusBadge function - now using the design system's color scheme approach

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
    return <PatientsSkeleton />;
  }

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title="Patient Management"
        description="Comprehensive patient records management with medical history, appointments, and communication tools"
        icon={Users}
        variant="primary"
        actions={
          canWrite("patients") ? (
            <Button
              onClick={() => router.push("/clinic-admin/patients/new")}
              className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add New Patient
            </Button>
          ) : null
        }
        stats={[
          {
            label: "Total Patients",
            value: patients.length,
            trend: patients.length > 0 ? "up" : "neutral",
            icon: Users,
          },
          {
            label: "New This Month",
            value: patients.filter((p) => {
              const createdDate = new Date(p.createdAt);
              const currentMonth = new Date();
              return (
                createdDate.getMonth() === currentMonth.getMonth() &&
                createdDate.getFullYear() === currentMonth.getFullYear()
              );
            }).length,
            trend: "up",
            icon: Activity,
          },
          {
            label: "Critical Cases",
            value: patients.filter((p) => p.status === "critical").length,
            trend:
              patients.filter((p) => p.status === "critical").length > 0
                ? "down"
                : "neutral",
            icon: Heart,
          },
          {
            label: "Average Age",
            value:
              patients.length > 0
                ? Math.round(
                    patients.reduce(
                      (sum, p) => {
                        const age = calculateAge(p.dateOfBirth);
                        return sum + (typeof age === 'number' ? age : 0);
                      },
                      0
                    ) / patients.length
                  )
                : 0,
            icon: Calendar,
          },
        ]}
      />

      {/* Stats Cards are now integrated into the header */}

      {/* Modern Search and Filters */}
      <ModernSectionCard
        title="Search & Filter"
        description="Find patients by name, email, phone, or medical information"
        icon={Search}
      >
        <div className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search patients by name, email, phone, or patient ID..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-12 h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg transition-all duration-200"
              />
            </div>
            <div className="w-full md:w-64">
              <Select
                value={`${sortBy}-${sortOrder}`}
                onValueChange={(value) => {
                  const [field, order] = value.split("-") as [
                    "status" | "createdAt" | "firstName" | "lastName",
                    "asc" | "desc"
                  ];
                  setSortBy(field);
                  setSortOrder(order);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                  <SelectValue placeholder="Sort by..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="status-desc">📊 Active First</SelectItem>
                  <SelectItem value="status-asc">📊 Inactive First</SelectItem>
                  <SelectItem value="createdAt-desc">📅 Newest First</SelectItem>
                  <SelectItem value="createdAt-asc">📅 Oldest First</SelectItem>
                  <SelectItem value="firstName-asc">👤 Name A-Z</SelectItem>
                  <SelectItem value="firstName-desc">👤 Name Z-A</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {searchTerm && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                🔍 Showing {pagination?.totalItems || 0} result
                {(pagination?.totalItems || 0) !== 1 ? "s" : ""} for &quot;
                <strong>{searchTerm}</strong>&quot;
              </p>
            </div>
          )}
        </div>
      </ModernSectionCard>

      {/* Modern Patients Table */}
      <ModernSectionCard
        title="Patient Directory"
        description={`Complete directory of ${patients.length} registered patients with their medical information and status`}
        icon={FileText}
      >
        <div className="p-6">
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 border-b border-gray-200">
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("firstName")}
                      className="h-auto p-0 font-semibold hover:text-blue-600 transition-colors"
                    >
                      Patient
                      {getSortIcon("firstName")}
                    </Button>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-900">
                    Age/Gender
                  </TableHead>
                  <TableHead className="font-semibold text-gray-900">
                    Contact
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("createdAt")}
                      className="h-auto p-0 font-semibold hover:text-blue-600 transition-colors"
                    >
                      Registration Date
                      {getSortIcon("createdAt")}
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("status")}
                      className="h-auto p-0 font-semibold hover:text-blue-600 transition-colors"
                    >
                      Status
                      {getSortIcon("status")}
                    </Button>
                  </TableHead>
                  <TableHead className="text-right font-semibold text-gray-900">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.map((patient, index) => {
                  const statusColorScheme = getColorScheme(
                    getStatusColor(patient.status || "active") as any
                  );
                  return (
                    <TableRow
                      key={patient.patientId}
                      className={`hover:bg-gray-50 transition-colors duration-200 ${
                        index % 2 === 0 ? "bg-white" : "bg-gray-25"
                      }`}
                    >
                      <TableCell className="py-4">
                        <div className="flex items-center space-x-4">
                          <PatientImageCell
                            patientId={patient.patientId}
                            firstName={patient.firstName}
                            lastName={patient.lastName}
                            size={48}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-gray-900 truncate">
                              {patient.firstName} {patient.lastName}
                            </div>
                            <div className="text-sm text-gray-600 truncate">
                              ID: {patient.patientId.slice(0, 8)}...
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="space-y-1">
                          <div className="font-medium text-gray-900">
                            {calculateAge(patient.dateOfBirth)} years
                          </div>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 capitalize">
                            {patient.gender || "Unknown"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <Mail className="h-4 w-4 text-gray-400" />
                            <span className="truncate font-medium">
                              {patient.email}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Phone className="h-4 w-4 text-gray-400" />
                            <span>{patient.phoneNumber}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">
                            {new Date(patient.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }
                            )}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${statusColorScheme.bg} ${statusColorScheme.text} ${statusColorScheme.border}`}
                        >
                          <div
                            className={`w-2 h-2 rounded-full mr-2 ${statusColorScheme.bg
                              .replace("bg-", "bg-")
                              .replace("-50", "-500")}`}
                          ></div>
                          {(patient.status || "active")
                            .charAt(0)
                            .toUpperCase() +
                            (patient.status || "active").slice(1)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right py-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              className="h-10 w-10 p-0 hover:bg-gray-100 rounded-lg transition-colors duration-200"
                            >
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-5 w-5 text-gray-500" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel className="font-semibold text-gray-900">
                              Patient Actions
                            </DropdownMenuLabel>
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(
                                  `/clinic-admin/patients/details/${patient.patientId}`
                                )
                              }
                              className="hover:bg-blue-50 hover:text-blue-900 transition-colors"
                            >
                              <UserCheck className="mr-2 h-4 w-4" />
                              View Patient Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleViewPatient(patient)}
                              className="hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Profile
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(
                                  `/clinic-admin/patients/details/${patient.patientId}?section=medical-history`
                                )
                              }
                              className="hover:bg-purple-50 hover:text-purple-900 transition-colors"
                            >
                              <FileText className="mr-2 h-4 w-4" />
                              Medical History
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleScheduleAppointment(patient)}
                              className="hover:bg-indigo-50 hover:text-indigo-900 transition-colors"
                            >
                              <CalendarPlus className="mr-2 h-4 w-4" />
                              Schedule Appointment
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleSendMessage(patient)}
                              className="hover:bg-cyan-50 hover:text-cyan-900 transition-colors"
                            >
                              <MessageSquare className="mr-2 h-4 w-4" />
                              Send Message
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(
                                  `/clinic-admin/patients/edit/${patient.patientId}`
                                )
                              }
                              className="hover:bg-amber-50 hover:text-amber-900 transition-colors"
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Patient Info
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(
                                  `/clinic-admin/patients/appointments/${patient.patientId}`
                                )
                              }
                              className="hover:bg-teal-50 hover:text-teal-900 transition-colors"
                            >
                              <Calendar className="mr-2 h-4 w-4" />
                              Appointment History
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleGenerateReport(patient)}
                              className="hover:bg-orange-50 hover:text-orange-900 transition-colors"
                            >
                              <FileText className="mr-2 h-4 w-4" />
                              Generate Report
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                              onClick={() => handleArchivePatient(patient)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Archive Patient
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {patients.length === 0 && (
              <div className="text-center py-16">
                <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                  <Users className="h-10 w-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {searchTerm ? "No patients found" : "No patients yet"}
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  {searchTerm
                    ? `No patients match "${searchTerm}". Try adjusting your search terms or check the spelling.`
                    : "Get started by adding your first patient to begin managing their medical records and appointments."}
                </p>
                {!searchTerm && (
                  <Button
                    onClick={() => router.push("/clinic-admin/patients/new")}
                    className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Your First Patient
                  </Button>
                )}
                {searchTerm && (
                  <Button
                    onClick={() => handleSearch("")}
                    variant="outline"
                    className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
                  >
                    Clear Search
                  </Button>
                )}
              </div>
            )}

            {/* Modern Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
                <div className="text-sm font-medium text-gray-600">
                  Showing {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} to {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} patients
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(pagination.currentPage - 1)}
                    disabled={!pagination.hasPreviousPage}
                    className="h-9 px-4 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  
                  {/* Page numbers */}
                  <div className="flex items-center space-x-1">
                    {[...Array(Math.min(5, pagination.totalPages))].map((_, index) => {
                      const pageNumber = Math.max(1, pagination.currentPage - 2) + index;
                      if (pageNumber > pagination.totalPages) return null;
                      
                      return (
                        <Button
                          key={pageNumber}
                          variant={pageNumber === pagination.currentPage ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(pageNumber)}
                          className={`h-9 w-9 p-0 ${
                            pageNumber === pagination.currentPage 
                              ? "bg-blue-600 text-white border-blue-600" 
                              : "border-2 border-gray-300 hover:border-gray-400"
                          }`}
                        >
                          {pageNumber}
                        </Button>
                      );
                    })}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(pagination.currentPage + 1)}
                    disabled={!pagination.hasNextPage}
                    className="h-9 px-4 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </ModernSectionCard>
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
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                        getColorScheme(
                          getStatusColor(
                            selectedPatient.status || "active"
                          ) as any
                        ).bg
                      } ${
                        getColorScheme(
                          getStatusColor(
                            selectedPatient.status || "active"
                          ) as any
                        ).text
                      } ${
                        getColorScheme(
                          getStatusColor(
                            selectedPatient.status || "active"
                          ) as any
                        ).border
                      }`}
                    >
                      <div
                        className={`w-2 h-2 rounded-full mr-2 ${getColorScheme(
                          getStatusColor(
                            selectedPatient.status || "active"
                          ) as any
                        )
                          .bg.replace("bg-", "bg-")
                          .replace("-50", "-500")}`}
                      ></div>
                      {(selectedPatient.status || "active")
                        .charAt(0)
                        .toUpperCase() +
                        (selectedPatient.status || "active").slice(1)}
                    </span>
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
                    router.push(
                      `/clinic-admin/patients/details/${selectedPatient.patientId}?section=medical-history`
                    );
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
