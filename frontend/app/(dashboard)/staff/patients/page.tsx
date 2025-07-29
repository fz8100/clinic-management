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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  User,
  Search,
  Phone,
  Mail,
  Calendar,
  Clock,
  FileText,
  ChevronRight,
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function StaffPatientsPage() {
  const user = useAppSelector(selectCurrentUser);
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();

  // Get all appointments for this staff member
  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery(
      user?.userId ? { staffId: user.userId } : undefined,
      { skip: !user?.userId }
    );

  // Get all patients for the clinic
  const { data: patientsData, isLoading: isLoadingPatients } =
    useGetPatientsQuery(
      user?.clinicId ? { clinicId: user.clinicId } : undefined,
      { skip: !user?.clinicId }
    );

  // Filter patients to only show those the staff has attended or will attend
  const relevantPatients = useMemo(() => {
    if (!appointmentsData?.appointments || !patientsData?.patients) return [];

    // Get unique patient IDs from staff's appointments
    const staffPatientIds = new Set(
      appointmentsData.appointments.map((apt) => apt.patientId)
    );

    // Filter patients to only include those with appointments with this staff member
    return patientsData.patients.filter((patient) =>
      staffPatientIds.has(patient.patientId)
    );
  }, [appointmentsData, patientsData]);

  // Filter patients based on search term
  const filteredPatients = useMemo(() => {
    if (!searchTerm.trim()) return relevantPatients;

    const searchLower = searchTerm.toLowerCase();
    return relevantPatients.filter(
      (patient) =>
        `${patient.firstName} ${patient.lastName}`
          .toLowerCase()
          .includes(searchLower) ||
        patient.email?.toLowerCase().includes(searchLower) ||
        patient.phoneNumber?.includes(searchTerm)
    );
  }, [relevantPatients, searchTerm]);

  // Get appointment history for each patient
  const getPatientAppointments = (patientId: string) => {
    return (
      appointmentsData?.appointments
        ?.filter((apt) => apt.patientId === patientId)
        .sort(
          (a, b) =>
            new Date(b.appointmentDate).getTime() -
            new Date(a.appointmentDate).getTime()
        ) || []
    );
  };

  const getNextAppointment = (patientId: string) => {
    const appointments = getPatientAppointments(patientId);
    return appointments.find(
      (apt) =>
        new Date(apt.appointmentDate) > new Date() && apt.status !== "cancelled"
    );
  };

  const getLastAppointment = (patientId: string) => {
    const appointments = getPatientAppointments(patientId);
    return appointments.find(
      (apt) =>
        new Date(apt.appointmentDate) <= new Date() &&
        apt.status === "completed"
    );
  };

  if (isLoadingAppointments || isLoadingPatients) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-600 mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading patients...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">My Patients</h1>
        <p className="text-muted-foreground">
          Patients you have attended or will attend in the future
        </p>
      </div>

      {/* Search and Summary */}
      <div className="flex items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search patients by name, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
          <span>Total: {filteredPatients.length} patients</span>
        </div>
      </div>

      {/* Patients Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Patient List
          </CardTitle>
          <CardDescription>
            Manage your assigned patients and their appointment history
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredPatients.length === 0 ? (
            <div className="text-center py-12">
              <User className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">
                {searchTerm ? "No patients found" : "No patients assigned"}
              </h3>
              <p className="text-muted-foreground">
                {searchTerm
                  ? "Try adjusting your search criteria"
                  : "You haven&apos;t been assigned any patients yet"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Last Visit</TableHead>
                    <TableHead>Next Visit</TableHead>
                    <TableHead>Total Visits</TableHead>
                    <TableHead className="w-20">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPatients.map((patient) => {
                    const appointments = getPatientAppointments(
                      patient.patientId
                    );
                    const nextAppointment = getNextAppointment(
                      patient.patientId
                    );
                    const lastAppointment = getLastAppointment(
                      patient.patientId
                    );

                    return (
                      <TableRow
                        key={patient.patientId}
                        className="hover:bg-muted/50"
                      >
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <div className="h-10 w-10 rounded-full bg-medical-100 flex items-center justify-center">
                              <User className="h-5 w-5 text-medical-600" />
                            </div>
                            <div>
                              <div className="font-medium">
                                {patient.firstName} {patient.lastName}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                ID: {patient.patientId.slice(-8)}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {patient.email && (
                              <div className="flex items-center text-sm">
                                <Mail className="h-3 w-3 mr-2 text-muted-foreground" />
                                {patient.email}
                              </div>
                            )}
                            {patient.phoneNumber && (
                              <div className="flex items-center text-sm">
                                <Phone className="h-3 w-3 mr-2 text-muted-foreground" />
                                {patient.phoneNumber}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {lastAppointment ? (
                            <div className="text-sm">
                              <div className="font-medium">
                                {new Date(
                                  lastAppointment.appointmentDate
                                ).toLocaleDateString()}
                              </div>
                              <div className="text-muted-foreground capitalize">
                                {lastAppointment.type}
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              No visits yet
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {nextAppointment ? (
                            <div className="text-sm">
                              <div className="font-medium flex items-center">
                                <Calendar className="h-3 w-3 mr-1" />
                                {new Date(
                                  nextAppointment.appointmentDate
                                ).toLocaleDateString()}
                              </div>
                              <div className="text-muted-foreground flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                {new Date(
                                  nextAppointment.appointmentDate
                                ).toLocaleTimeString("en-US", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              No upcoming visits
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline">
                              {appointments.length} visits
                            </Badge>
                            {appointments.filter(
                              (apt) => apt.status === "completed"
                            ).length > 0 && (
                              <Badge
                                variant="secondary"
                                className="bg-success-100 text-success-700"
                              >
                                {
                                  appointments.filter(
                                    (apt) => apt.status === "completed"
                                  ).length
                                }{" "}
                                completed
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              // Navigate to patient details page
                              router.push(
                                `/staff/patients/${patient.patientId}`
                              );
                            }}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
