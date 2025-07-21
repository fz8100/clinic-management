"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useGetPatientsQuery } from "@/store/api/patientsApi";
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
    // TODO: Implement messaging functionality
    toast.info("Messaging feature coming soon");
  };

  const handleViewMedicalRecord = (patient: any) => {
    router.push(`/clinic-admin/patients/medical-record/${patient.patientId}`);
  };

  const handleViewAppointmentHistory = (patient: any) => {
    router.push(`/clinic-admin/patients/appointments/${patient.patientId}`);
  };

  const handleGenerateReport = (patient: any) => {
    toast.success("Generating patient report...");
    // TODO: Implement report generation
  };

  const handleArchivePatient = async (patient: any) => {
    if (
      confirm(
        `Are you sure you want to archive ${patient.firstName} ${patient.lastName}? This action can be undone later.`
      )
    ) {
      try {
        // TODO: Add API call for archiving
        toast.success(
          `${patient.firstName} ${patient.lastName} has been archived`
        );
      } catch (error) {
        toast.error("Failed to archive patient");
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
                      Unknown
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
                          onClick={() => handleViewPatient(patient)}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          View Profile
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleViewMedicalRecord(patient)}
                        >
                          <FileText className="mr-2 h-4 w-4" />
                          Medical Record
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
                          onClick={() => handleEditPatient(patient)}
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Patient Info
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleViewAppointmentHistory(patient)}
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
                    handleViewMedicalRecord(selectedPatient);
                  }}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Medical Record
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
