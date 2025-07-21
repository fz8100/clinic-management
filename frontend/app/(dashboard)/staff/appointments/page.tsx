"use client";

import React, { useState, useMemo } from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectCurrentUser } from "@/store/slices/authSlice";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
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
import { Badge } from "@/components/ui/badge";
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
  Calendar,
  Search,
  Clock,
  User,
  ChevronLeft,
  ChevronRight,
  Filter,
  CalendarDays,
} from "lucide-react";

type FilterType = "all" | "past" | "future";

export default function MyAppointmentsPage() {
  const user = useAppSelector(selectCurrentUser);
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Get all appointments for this staff member
  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery(
      user?.userId ? { staffId: user.userId } : undefined,
      { skip: !user?.userId }
    );

  // Get all patients to get patient names
  const { data: patientsData, isLoading: isLoadingPatients } =
    useGetPatientsQuery(
      user?.clinicId ? { clinicId: user.clinicId } : undefined,
      { skip: !user?.clinicId }
    );

  // Create a map of patient ID to patient info for quick lookup
  const patientsMap = useMemo(() => {
    const map = new Map();
    if (patientsData?.patients) {
      patientsData.patients.forEach((patient) => {
        map.set(patient.patientId, patient);
      });
    }
    return map;
  }, [patientsData]);

  // Filter appointments based on time filter
  const filteredByTime = useMemo(() => {
    if (!appointmentsData?.appointments || !Array.isArray(appointmentsData.appointments)) {
      return [];
    }

    const now = new Date();
    let filtered = [...appointmentsData.appointments];

    switch (filter) {
      case "past":
        filtered = appointmentsData.appointments.filter(
          (apt) => new Date(apt.appointmentDate) < now
        );
        break;
      case "future":
        filtered = appointmentsData.appointments.filter(
          (apt) => new Date(apt.appointmentDate) >= now
        );
        break;
      default:
        break;
    }

    return filtered.sort(
      (a, b) =>
        new Date(b.appointmentDate).getTime() -
        new Date(a.appointmentDate).getTime()
    );
  }, [appointmentsData, filter]);

  // Filter by search term
  const filteredAppointments = useMemo(() => {
    if (!searchTerm.trim()) return filteredByTime;

    const searchLower = searchTerm.toLowerCase();
    return filteredByTime.filter((appointment) => {
      const patient = patientsMap.get(appointment.patientId);
      const patientName = patient
        ? `${patient.firstName} ${patient.lastName}`
        : "";

      return (
        patientName.toLowerCase().includes(searchLower) ||
        appointment.type.toLowerCase().includes(searchLower) ||
        appointment.status.toLowerCase().includes(searchLower) ||
        appointment.notes?.toLowerCase().includes(searchLower) ||
        appointment.patientId.includes(searchTerm)
      );
    });
  }, [filteredByTime, searchTerm, patientsMap]);

  // Pagination
  const totalPages = Math.ceil(filteredAppointments.length / itemsPerPage);
  const paginatedAppointments = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredAppointments.slice(start, start + itemsPerPage);
  }, [filteredAppointments, currentPage]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-success-100 text-success-700 border-success-200";
      case "confirmed":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "in-progress":
        return "bg-medical-100 text-medical-700 border-medical-200";
      case "cancelled":
        return "bg-error-100 text-error-700 border-error-200";
      case "no-show":
        return "bg-gray-100 text-gray-700 border-gray-200";
      default:
        return "bg-warning-100 text-warning-700 border-warning-200";
    }
  };

  const getPatientName = (patientId: string) => {
    const patient = patientsMap.get(patientId);
    return patient
      ? `${patient.firstName} ${patient.lastName}`
      : `Patient ${patientId.slice(-8)}`;
  };

  if (isLoadingAppointments || isLoadingPatients) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-600 mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">My Appointments</h1>
        <p className="text-muted-foreground">
          View and manage all your past and future appointments
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Total
                </p>
                <p className="text-2xl font-bold">
                  {appointmentsData?.appointments?.length || 0}
                </p>
              </div>
              <Calendar className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Completed
                </p>
                <p className="text-2xl font-bold text-success-600">
                  {appointmentsData?.appointments?.filter(
                    (apt) => apt.status === "completed"
                  ).length || 0}
                </p>
              </div>
              <CalendarDays className="h-8 w-8 text-success-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Upcoming
                </p>
                <p className="text-2xl font-bold text-blue-600">
                  {appointmentsData?.appointments?.filter(
                    (apt) =>
                      new Date(apt.appointmentDate) >= new Date() &&
                      apt.status !== "cancelled"
                  ).length || 0}
                </p>
              </div>
              <Clock className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Cancelled
                </p>
                <p className="text-2xl font-bold text-error-600">
                  {appointmentsData?.appointments?.filter(
                    (apt) => apt.status === "cancelled"
                  ).length || 0}
                </p>
              </div>
              <Filter className="h-8 w-8 text-error-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by patient name, type, or status..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Select
            value={filter}
            onValueChange={(value: FilterType) => {
              setFilter(value);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Appointments</SelectItem>
              <SelectItem value="future">Future</SelectItem>
              <SelectItem value="past">Past</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Appointments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Appointments ({filteredAppointments.length})
          </CardTitle>
          <CardDescription>
            {filter === "all" && "All your appointments"}
            {filter === "future" && "Your upcoming appointments"}
            {filter === "past" && "Your past appointments"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {paginatedAppointments.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">
                {searchTerm ? "No appointments found" : "No appointments"}
              </h3>
              <p className="text-muted-foreground">
                {searchTerm
                  ? "Try adjusting your search criteria"
                  : filter === "future"
                  ? "You have no upcoming appointments"
                  : filter === "past"
                  ? "You have no past appointments"
                  : "You have no appointments yet"}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedAppointments.map((appointment) => (
                      <TableRow
                        key={appointment.appointmentId}
                        className="hover:bg-muted/50"
                      >
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-medium">
                              {new Date(
                                appointment.appointmentDate
                              ).toLocaleDateString("en-US", {
                                weekday: "short",
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </div>
                            <div className="text-sm text-muted-foreground flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              {new Date(
                                appointment.appointmentDate
                              ).toLocaleTimeString("en-US", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <div className="h-8 w-8 rounded-full bg-medical-100 flex items-center justify-center">
                              <User className="h-4 w-4 text-medical-600" />
                            </div>
                            <div>
                              <div className="font-medium">
                                {getPatientName(appointment.patientId)}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                ID: {appointment.patientId.slice(-8)}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="capitalize">{appointment.type}</span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {appointment.duration} min
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(appointment.status)}>
                            {appointment.status.replace("-", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            {appointment.notes ? (
                              <p
                                className="text-sm text-muted-foreground truncate"
                                title={appointment.notes}
                              >
                                {appointment.notes}
                              </p>
                            ) : (
                              <span className="text-sm text-muted-foreground italic">
                                No notes
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <div className="text-sm text-muted-foreground">
                    Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                    {Math.min(
                      currentPage * itemsPerPage,
                      filteredAppointments.length
                    )}{" "}
                    of {filteredAppointments.length} appointments
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage((page) => Math.max(1, page - 1))
                      }
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <div className="flex items-center space-x-1">
                      {Array.from(
                        { length: Math.min(5, totalPages) },
                        (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }

                          return (
                            <Button
                              key={pageNum}
                              variant={
                                currentPage === pageNum ? "default" : "outline"
                              }
                              size="sm"
                              onClick={() => setCurrentPage(pageNum)}
                              className="w-10"
                            >
                              {pageNum}
                            </Button>
                          );
                        }
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage((page) => Math.min(totalPages, page + 1))
                      }
                      disabled={currentPage === totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
