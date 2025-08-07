"use client";

import React, { useState, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useGetPatientByIdQuery } from "@/store/api/patientsApi";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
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
  ModernStatsCard,
} from "@/components/ui/modern/ModernComponents";
import {
  designSystem,
  getColorScheme,
  getStatusColor,
} from "@/lib/designSystem";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Calendar,
  Search,
  Filter,
  Download,
  Eye,
  Clock,
  User,
  Activity,
  ChevronLeft,
  Heart,
  ChevronRight,
  CalendarPlus,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/useToast";

interface AppointmentFilters {
  status: string;
  staffId: string;
  appointmentType: string;
  dateRange: string;
}

export default function PatientAppointmentHistoryPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();

  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);

  const patientId = params.patientId as string;

  // State
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [showAppointmentDialog, setShowAppointmentDialog] = useState(false);
  const [filters, setFilters] = useState<AppointmentFilters>({
    status: "",
    staffId: "",
    appointmentType: "",
    dateRange: "",
  });

  const itemsPerPage = 10;

  // Data queries
  const { data: patientData, isLoading: isLoadingPatient } =
    useGetPatientByIdQuery(patientId, { skip: !patientId });

  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery({ patientId: patientId }, { skip: !patientId });

  const { data: staffData } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    { skip: !clinicId }
  );

  const patient = patientData?.patient;
  const appointments = useMemo(() => appointmentsData?.appointments || [], [appointmentsData?.appointments]);
  const staffMembers = useMemo(() =>
    staffData?.users?.filter((user) => user.role === "staff") || [], 
    [staffData?.users]
  );

  // Filter and search logic
  const filteredAppointments = useMemo(() => {
    let filtered = appointments;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter((appointment) => {
        const staff = staffMembers.find(
          (s) => s.userId === appointment.staffId
        );
        const staffName = staff ? `${staff.firstName} ${staff.lastName}` : "";
        const appointmentType = appointment.type || "";
        const status = appointment.status || "";
        const notes = appointment.notes || "";

        return (
          staffName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          appointmentType.toLowerCase().includes(searchTerm.toLowerCase()) ||
          status.toLowerCase().includes(searchTerm.toLowerCase()) ||
          notes.toLowerCase().includes(searchTerm.toLowerCase())
        );
      });
    }

    // Apply filters
    if (filters.status && filters.status !== "all") {
      filtered = filtered.filter(
        (appointment) => appointment.status === filters.status
      );
    }

    if (filters.appointmentType && filters.appointmentType !== "all") {
      filtered = filtered.filter(
        (appointment) => appointment.type === filters.appointmentType
      );
    }

    if (filters.dateRange && filters.dateRange !== "all") {
      const now = new Date();
      const filterDate = new Date(now);

      switch (filters.dateRange) {
        case "week":
          filterDate.setDate(now.getDate() - 7);
          break;
        case "month":
          filterDate.setMonth(now.getMonth() - 1);
          break;
        case "quarter":
          filterDate.setMonth(now.getMonth() - 3);
          break;
        case "year":
          filterDate.setFullYear(now.getFullYear() - 1);
          break;
      }

      filtered = filtered.filter(
        (appointment) => new Date(appointment.appointmentDate) >= filterDate
      );
    }

    // Sort by date (most recent first)
    return filtered.sort(
      (a, b) =>
        new Date(b.appointmentDate).getTime() -
        new Date(a.appointmentDate).getTime()
    );
  }, [appointments, searchTerm, filters, staffMembers]);

  // Pagination logic
  const totalPages = Math.ceil(filteredAppointments.length / itemsPerPage);
  const paginatedAppointments = filteredAppointments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Authorization check
  if (!["clinic_admin", "super_admin", "staff"].includes(userRole || "")) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to view appointment history.
          </p>
        </div>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const colorScheme = getColorScheme(status as any);
    return (
      <span
        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${colorScheme?.bg} ${colorScheme?.text} ${colorScheme?.border}`}
      >
        <div
          className={`w-2 h-2 rounded-full mr-2 ${colorScheme?.bg
            .replace("bg-", "bg-")
            .replace("-50", "-500")}`}
        ></div>
        {status.charAt(0).toUpperCase() + status.slice(1).replace("-", " ")}
      </span>
    );
  };

  const handleViewAppointment = (appointment: any) => {
    setSelectedAppointment(appointment);
    setShowAppointmentDialog(true);
  };

  const clearFilters = () => {
    setFilters({
      status: "",
      staffId: "",
      appointmentType: "",
      dateRange: "",
    });
    setSearchTerm("");
    setCurrentPage(1);
  };

  const exportAppointments = () => {
    // TODO: Implement export functionality
    toast.info("Export functionality will be implemented soon");
  };

  if (isLoadingPatient || isLoadingAppointments) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
            <Activity className="h-8 w-8 animate-spin text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Loading Appointment History
          </h3>
          <p className="text-sm text-gray-600">
            Please wait while we fetch the patient&apos;s appointment data...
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
            The patient you&apos;re looking for doesn&apos;t exist or you don&apos;t have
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

  const getAppointmentStats = () => {
    const total = appointments.length;
    const completed = appointments.filter(
      (apt) => apt.status === "completed"
    ).length;
    const upcoming = appointments.filter((apt) => {
      const appointmentDate = new Date(apt.appointmentDate);
      const now = new Date();
      return (
        appointmentDate > now && ["scheduled", "confirmed"].includes(apt.status)
      );
    }).length;
    const cancelled = appointments.filter(
      (apt) => apt.status === "cancelled"
    ).length;

    return { total, completed, upcoming, cancelled };
  };

  const stats = getAppointmentStats();

  return (
    <div className="h-full space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Modern Header with Stats */}
      <ModernPageHeader
        title={`${patient.firstName} ${patient.lastName}'s Appointments`}
        description="Complete appointment history with filtering, search capabilities, and detailed medical records"
        icon={Calendar}
        variant="primary"
        breadcrumb={[
          { label: "Patient Management", href: "/clinic-admin/patients" },
          { label: "Appointment History" },
        ]}
        stats={[
          {
            label: "Total Appointments",
            value: stats.total.toString(),
            icon: Calendar,
            color: "blue",
          },
          {
            label: "Completed",
            value: stats.completed.toString(),
            icon: Activity,
            color: "green",
          },
          {
            label: "Upcoming",
            value: stats.upcoming.toString(),
            icon: Clock,
            color: "blue",
          },
          {
            label: "Cancelled",
            value: stats.cancelled.toString(),
            icon: AlertTriangle,
            color: "red",
          },
        ]}
        actions={
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Button
              variant="outline"
              onClick={() => router.push("/clinic-admin/patients")}
              className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Patients
            </Button>
            <Button
              variant="outline"
              onClick={exportAppointments}
              className="h-11 px-6 border-2 border-emerald-300 hover:border-emerald-400 bg-white hover:bg-emerald-50 text-emerald-700 hover:text-emerald-800 transition-all duration-200"
            >
              <Download className="mr-2 h-4 w-4" />
              Export History
            </Button>
            <Button
              onClick={() =>
                router.push(
                  `/clinic-admin/appointments/new?patientId=${patientId}`
                )
              }
              className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              <CalendarPlus className="mr-2 h-4 w-4" />
              Schedule New Appointment
            </Button>
          </div>
        }
      />

      {/* Modern Patient Overview */}
      <ModernSectionCard
        title="Patient Overview"
        description="Patient information and appointment summary for comprehensive medical care tracking"
        icon={User}
        actions={
          <div className="flex items-center space-x-2">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                getColorScheme(
                  getStatusColor(patient.status || "active") as any
                )?.bg
              } ${
                getColorScheme(
                  getStatusColor(patient.status || "active") as any
                )?.text
              } ${
                getColorScheme(
                  getStatusColor(patient.status || "active") as any
                )?.border
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full mr-2 ${getColorScheme(
                  getStatusColor(patient.status || "active") as any
                )
                  ?.bg.replace("bg-", "bg-")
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
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
              <span className="text-xl font-bold text-white">
                {patient.firstName?.charAt(0)}
                {patient.lastName?.charAt(0)}
              </span>
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {patient.firstName} {patient.lastName}
              </h3>
              <div className="space-y-1">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800 font-mono">
                    🆔 ID: {patient.patientId.slice(0, 8)}
                  </span>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                    📧 {patient.email}
                  </span>
                </div>
                <p className="text-sm text-gray-600 font-medium">
                  📅 Patient since:{" "}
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

      {/* Modern Filters and Search */}
      <ModernSectionCard
        title="Advanced Search & Filters"
        description="Filter appointments by status, staff member, type, and date range for precise appointment tracking"
        icon={Filter}
        actions={
          <span className="text-sm font-medium text-gray-600">
            {filteredAppointments.length} of {appointments.length} appointments
          </span>
        }
      >
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <Label
                htmlFor="search"
                className="text-sm font-medium text-gray-700"
              >
                Search
              </Label>
              <div className="relative mt-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search appointments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium text-gray-700">
                Status
              </Label>
              <Select
                value={filters.status}
                onValueChange={(value) =>
                  setFilters({ ...filters, status: value })
                }
              >
                <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 mt-1">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="no-show">No Show</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-medium text-gray-700">
                Staff Member
              </Label>
              <Select
                value={filters.staffId}
                onValueChange={(value) =>
                  setFilters({ ...filters, staffId: value })
                }
              >
                <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 mt-1">
                  <SelectValue placeholder="All staff" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All staff</SelectItem>
                  {staffMembers.map((staff) => (
                    <SelectItem key={staff.userId} value={staff.userId}>
                      {staff.firstName} {staff.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-medium text-gray-700">
                Date Range
              </Label>
              <Select
                value={filters.dateRange}
                onValueChange={(value) =>
                  setFilters({ ...filters, dateRange: value })
                }
              >
                <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 mt-1">
                  <SelectValue placeholder="All dates" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All dates</SelectItem>
                  <SelectItem value="last7days">Last 7 days</SelectItem>
                  <SelectItem value="last30days">Last 30 days</SelectItem>
                  <SelectItem value="last90days">Last 90 days</SelectItem>
                  <SelectItem value="lastyear">Last year</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={clearFilters}
                className="w-full h-11 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </div>
      </ModernSectionCard>

      {/* Modern Appointments Table */}
      <ModernSectionCard
        title="Appointment History"
        description={`Comprehensive appointment records with detailed medical information and session notes`}
        icon={FileText}
        actions={
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-600">
              Showing {paginatedAppointments.length} of{" "}
              {filteredAppointments.length} appointments
            </span>
            {filteredAppointments.length !== appointments.length && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Filtered
              </span>
            )}
          </div>
        }
      >
        <div className="p-6">
          {paginatedAppointments.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
              <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
                <Calendar className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No appointments found
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                {filteredAppointments.length === 0 && appointments.length > 0
                  ? "Try adjusting your search or filters to find the appointments you're looking for."
                  : "This patient has no appointment history yet."}
              </p>
              {filteredAppointments.length === 0 &&
                appointments.length === 0 && (
                  <Button
                    onClick={() =>
                      router.push(
                        `/clinic-admin/appointments/new?patientId=${patientId}`
                      )
                    }
                    className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <CalendarPlus className="mr-2 h-4 w-4" />
                    Schedule First Appointment
                  </Button>
                )}
            </div>
          ) : (
            <>
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
                <Table>
                  <TableHeader className="bg-gray-50">
                    <TableRow className="border-b border-gray-200">
                      <TableHead className="font-semibold text-gray-900">
                        Date & Time
                      </TableHead>
                      <TableHead className="font-semibold text-gray-900">
                        Type
                      </TableHead>
                      <TableHead className="font-semibold text-gray-900">
                        Staff
                      </TableHead>
                      <TableHead className="font-semibold text-gray-900">
                        Duration
                      </TableHead>
                      <TableHead className="font-semibold text-gray-900">
                        Status
                      </TableHead>
                      <TableHead className="font-semibold text-gray-900">
                        Notes
                      </TableHead>
                      <TableHead className="text-right font-semibold text-gray-900">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedAppointments.map((appointment) => {
                      const staff = staffMembers.find(
                        (s) => s.userId === appointment.staffId
                      );

                      return (
                        <TableRow key={appointment.appointmentId}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <div className="font-medium">
                                  {new Date(
                                    appointment.appointmentDate
                                  ).toLocaleDateString()}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  {new Date(
                                    appointment.appointmentDate
                                  ).toLocaleTimeString("en-US", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="capitalize">
                              {appointment.type}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span>
                                {staff
                                  ? `${staff.firstName} ${staff.lastName}`
                                  : "Unknown"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>{appointment.duration} min</TableCell>
                          <TableCell>
                            {getStatusBadge(appointment.status)}
                          </TableCell>
                          <TableCell>
                            <div className="max-w-xs truncate">
                              {appointment.notes || "No notes"}
                            </div>
                          </TableCell>
                          <TableCell className="text-right py-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewAppointment(appointment)}
                              className="h-10 w-10 p-0 hover:bg-gradient-to-br hover:from-blue-100 hover:to-blue-200 rounded-lg transition-all duration-200 hover:shadow-md"
                            >
                              <Eye className="h-4 w-4 text-blue-600" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                    {Math.min(
                      currentPage * itemsPerPage,
                      filteredAppointments.length
                    )}{" "}
                    of {filteredAppointments.length} results
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (page) => (
                          <Button
                            key={page}
                            variant={
                              page === currentPage ? "default" : "outline"
                            }
                            size="sm"
                            onClick={() => setCurrentPage(page)}
                            className="w-8 h-8 p-0"
                          >
                            {page}
                          </Button>
                        )
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </ModernSectionCard>

      {/* Modern Appointment Details Dialog */}
      <Dialog
        open={showAppointmentDialog}
        onOpenChange={setShowAppointmentDialog}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-4 border-b border-gray-200">
            <DialogTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              Appointment Details
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              Complete information about this appointment session including
              medical records and notes
            </DialogDescription>
          </DialogHeader>
          {selectedAppointment && (
            <div className="space-y-6 pt-4">
              {/* Basic Info Section */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-blue-900 mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Appointment Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-medium text-blue-700 uppercase tracking-wide">
                      Date & Time
                    </Label>
                    <p className="text-sm font-medium text-blue-900 mt-1">
                      {new Date(
                        selectedAppointment.appointmentDate
                      ).toLocaleDateString("en-US", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}{" "}
                      at{" "}
                      {new Date(
                        selectedAppointment.appointmentDate
                      ).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-blue-700 uppercase tracking-wide">
                      Type
                    </Label>
                    <p className="text-sm font-medium text-blue-900 mt-1 capitalize">
                      {selectedAppointment.type}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-blue-700 uppercase tracking-wide">
                      Duration
                    </Label>
                    <p className="text-sm font-medium text-blue-900 mt-1">
                      {selectedAppointment.duration} minutes
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-blue-700 uppercase tracking-wide">
                      Status
                    </Label>
                    <div className="mt-1">
                      {getStatusBadge(selectedAppointment.status)}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-blue-700 uppercase tracking-wide">
                      Staff Member
                    </Label>
                    <p className="text-sm font-medium text-blue-900 mt-1">
                      {(() => {
                        const staff = staffMembers.find(
                          (s) => s.userId === selectedAppointment.staffId
                        );
                        return staff
                          ? `${staff.firstName} ${staff.lastName}`
                          : "Unknown";
                      })()}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-blue-700 uppercase tracking-wide">
                      Created
                    </Label>
                    <p className="text-sm font-medium text-blue-900 mt-1">
                      {new Date(
                        selectedAppointment.createdAt
                      ).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              {selectedAppointment.notes && (
                <div className="bg-gradient-to-br from-gray-50 to-slate-50 border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Appointment Notes
                  </h4>
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {selectedAppointment.notes}
                    </p>
                  </div>
                </div>
              )}

              {(selectedAppointment.diagnosis ||
                selectedAppointment.medications) && (
                <div className="bg-gradient-to-br from-emerald-50 to-green-50 border border-emerald-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-emerald-900 mb-4 flex items-center gap-2">
                    <Heart className="h-4 w-4" />
                    Medical Session Details
                  </h4>
                  <div className="space-y-4">
                    {selectedAppointment.diagnosis && (
                      <div>
                        <Label className="text-xs font-medium text-emerald-700 uppercase tracking-wide">
                          Diagnosis
                        </Label>
                        <div className="mt-2 bg-white border border-emerald-200 rounded-lg p-4">
                          <p className="text-sm text-emerald-900 leading-relaxed">
                            {selectedAppointment.diagnosis}
                          </p>
                        </div>
                      </div>
                    )}
                    {selectedAppointment.medications && (
                      <div>
                        <Label className="text-xs font-medium text-emerald-700 uppercase tracking-wide">
                          Medications
                        </Label>
                        <div className="mt-2 bg-white border border-emerald-200 rounded-lg p-4">
                          <p className="text-sm text-emerald-900 leading-relaxed">
                            {selectedAppointment.medications}
                          </p>
                        </div>
                      </div>
                    )}
                    {selectedAppointment.followUpRequired && (
                      <div className="flex items-center gap-2 pt-2">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 border border-yellow-300">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Follow-up Required
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
