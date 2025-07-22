"use client";

import React, { useState } from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectCurrentUser } from "@/store/slices/authSlice";
import {
  useGetAppointmentsQuery,
  useUpdateAppointmentMutation,
} from "@/store/api/appointmentsApi";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  AlertCircle,
  Activity,
  UserCheck,
  FileText,
  MessageSquare,
  Check,
  X,
} from "lucide-react";
import { useToast } from "@/hooks/useToast";

export default function StaffDashboard() {
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [declineReason, setDeclineReason] = useState("");
  const [isDeclineSheetOpen, setIsDeclineSheetOpen] = useState(false);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [isAppointmentSheetOpen, setIsAppointmentSheetOpen] = useState(false);
  const [isCompletionSheetOpen, setIsCompletionSheetOpen] = useState(false);
  const [completingAppointment, setCompletingAppointment] = useState<any>(null);
  const [sessionNotes, setSessionNotes] = useState("");
  const [sessionDiagnosis, setSessionDiagnosis] = useState("");
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [medications, setMedications] = useState("");

  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery(
      user?.userId ? { staffId: user.userId } : undefined,
      { skip: !user?.userId }
    );

  const [updateAppointment] = useUpdateAppointmentMutation();

  // Redirect if not staff
  if (userRole !== "staff") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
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

  const todayAppointments =
    appointmentsData?.appointments?.filter(
      (apt) =>
        new Date(apt.appointmentDate).toDateString() ===
        new Date().toDateString()
    ) || [];

  const upcomingAppointments =
    appointmentsData?.appointments
      ?.filter(
        (apt) =>
          new Date(apt.appointmentDate) > new Date() &&
          new Date(apt.appointmentDate).toDateString() !==
            new Date().toDateString()
      )
      .slice(0, 5) || [];

  // Calculate weekly metrics
  const startOfWeek = new Date();
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 6);

  const weeklyAppointments =
    appointmentsData?.appointments?.filter((apt) => {
      const aptDate = new Date(apt.appointmentDate);
      return aptDate >= startOfWeek && aptDate <= endOfWeek;
    }) || [];

  const assignedAppointments = weeklyAppointments.filter(
    (apt) => apt.status !== "cancelled"
  );
  const acceptedAppointments = weeklyAppointments.filter(
    (apt) =>
      apt.status === "confirmed" ||
      apt.status === "completed" ||
      apt.status === "in-progress"
  );

  const completionRate =
    assignedAppointments.length > 0
      ? Math.round(
          (acceptedAppointments.length / assignedAppointments.length) * 100
        )
      : 0;

  const nextAppointment = appointmentsData?.appointments
    ?.filter(
      (apt) =>
        new Date(apt.appointmentDate) > new Date() && apt.status === "scheduled"
    )
    .sort(
      (a, b) =>
        new Date(a.appointmentDate).getTime() -
        new Date(b.appointmentDate).getTime()
    )[0];

  const completedToday = todayAppointments.filter(
    (apt) => apt.status === "completed"
  ).length;
  const pendingToday = todayAppointments.filter(
    (apt) => apt.status === "scheduled"
  ).length;

  const handleAcceptAppointment = async (appointmentId: string) => {
    try {
      await updateAppointment({
        appointmentId,
        data: { status: "confirmed" },
      }).unwrap();
      toast.success("Appointment accepted successfully");
    } catch (error) {
      toast.error("Failed to accept appointment");
    }
  };

  const handleDeclineAppointment = async () => {
    try {
      await updateAppointment({
        appointmentId: selectedAppointmentId,
        data: {
          status: "cancelled",
          notes: `Cancelled by staff: ${declineReason}`,
        },
      }).unwrap();
      toast.success("Appointment declined successfully");
      setIsDeclineSheetOpen(false);
      setDeclineReason("");
      setSelectedAppointmentId("");
    } catch (error) {
      toast.error("Failed to decline appointment");
    }
  };

  const openDeclineSheet = (appointmentId: string) => {
    setSelectedAppointmentId(appointmentId);
    setIsDeclineSheetOpen(true);
  };

  const openAppointmentDetails = (appointment: any) => {
    setSelectedAppointment(appointment);
    setIsAppointmentSheetOpen(true);
  };

  const openCompletionSheet = (appointment: any) => {
    setCompletingAppointment(appointment);
    setSessionNotes("");
    setSessionDiagnosis("");
    setFollowUpRequired(false);
    setMedications("");
    setIsCompletionSheetOpen(true);
  };

  const handleCompleteAppointment = async () => {
    if (!completingAppointment) return;
    
    try {
      await updateAppointment({
        appointmentId: completingAppointment.appointmentId,
        data: {
          status: "completed",
          notes: sessionNotes,
          diagnosis: sessionDiagnosis,
          medications: medications,
          followUpRequired: followUpRequired,
          completedAt: new Date().toISOString()
        },
      }).unwrap();
      
      toast.success("Appointment completed successfully");
      setIsCompletionSheetOpen(false);
      setCompletingAppointment(null);
    } catch (error) {
      toast.error("Failed to complete appointment");
    }
  };

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">My Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, Dr. {user?.lastName}. Here&apos;s your schedule for
          today.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Today's Appointments
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayAppointments.length}</div>
            <p className="text-xs text-muted-foreground">
              {pendingToday} pending, {completedToday} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Appointments
            </CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {assignedAppointments.length}
            </div>
            <p className="text-xs text-muted-foreground">Assigned this week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Completion Rate
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completionRate}%</div>
            <p className="text-xs text-muted-foreground">
              {acceptedAppointments.length} of {assignedAppointments.length}{" "}
              accepted
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Next Appointment
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {nextAppointment
                ? new Date(nextAppointment.appointmentDate).toLocaleTimeString(
                    "en-US",
                    {
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  )
                : "None"}
            </div>
            <p className="text-xs text-muted-foreground">
              {nextAppointment
                ? `${
                    new Date(nextAppointment.appointmentDate).toDateString() ===
                    new Date().toDateString()
                      ? "Today"
                      : new Date(
                          nextAppointment.appointmentDate
                        ).toLocaleDateString()
                  }`
                : "No scheduled appointments"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Schedule */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Today's Schedule
          </CardTitle>
          <CardDescription>
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {todayAppointments.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">
                No appointments today
              </h3>
              <p className="text-muted-foreground">Enjoy your day off!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {todayAppointments
                .sort(
                  (a, b) =>
                    new Date(a.appointmentDate).getTime() -
                    new Date(b.appointmentDate).getTime()
                )
                .map((appointment) => (
                  <div
                    key={appointment.appointmentId}
                    className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="flex flex-col items-center">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">
                          {new Date(
                            appointment.appointmentDate
                          ).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">
                          Patient ID: {appointment.patientId.slice(-8)}
                        </p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {appointment.type} • {appointment.duration} minutes
                        </p>
                        {appointment.notes && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {appointment.notes}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          appointment.status === "completed"
                            ? "bg-success-100 text-success-700"
                            : appointment.status === "in-progress"
                            ? "bg-medical-100 text-medical-700"
                            : appointment.status === "cancelled"
                            ? "bg-error-100 text-error-700"
                            : appointment.status === "confirmed"
                            ? "bg-success-100 text-success-700"
                            : "bg-warning-100 text-warning-700"
                        }`}
                      >
                        {appointment.status}
                      </span>
                      {appointment.status === "scheduled" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleAcceptAppointment(appointment.appointmentId)
                            }
                          >
                            <Check className="h-3 w-3 mr-1" />
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() =>
                              openDeclineSheet(appointment.appointmentId)
                            }
                          >
                            <X className="h-3 w-3 mr-1" />
                            Decline
                          </Button>
                        </>
                      )}
                      {appointment.status === "confirmed" && (
                        <Button 
                          size="sm"
                          onClick={() => openCompletionSheet(appointment)}
                        >
                          Complete
                        </Button>
                      )}
                      {appointment.status === "in-progress" && (
                        <Button size="sm" variant="success">
                          Complete
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upcoming Appointments & Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Upcoming Appointments */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Appointments</CardTitle>
            <CardDescription>
              Your schedule for the next few days
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No upcoming appointments
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingAppointments.map((appointment) => (
                  <div
                    key={appointment.appointmentId}
                    className="flex items-center justify-between p-3 bg-muted/30 rounded-md cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => openAppointmentDetails(appointment)}
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {new Date(
                          appointment.appointmentDate
                        ).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        at{" "}
                        {new Date(
                          appointment.appointmentDate
                        ).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {appointment.type} • Patient ID:{" "}
                        {appointment.patientId.slice(-8)}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-full text-xs ${
                        appointment.status === "confirmed"
                          ? "bg-success-100 text-success-700"
                          : appointment.status === "scheduled"
                          ? "bg-warning-100 text-warning-700"
                          : "bg-muted-100 text-muted-700"
                      }`}
                    >
                      {appointment.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions & Availability */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and settings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <Button
                className="justify-start h-12"
                variant="outline"
                onClick={() => (window.location.href = "/staff/availability")}
              >
                <Activity className="mr-3 h-4 w-4" />
                Update Availability
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daily Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Summary</CardTitle>
          <CardDescription>
            Your performance and activity summary
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-success-100 rounded-full mb-2">
                <CheckCircle className="h-6 w-6 text-success-600" />
              </div>
              <div className="text-2xl font-bold">{completedToday}</div>
              <p className="text-sm text-muted-foreground">Completed Today</p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-warning-100 rounded-full mb-2">
                <AlertCircle className="h-6 w-6 text-warning-600" />
              </div>
              <div className="text-2xl font-bold">{pendingToday}</div>
              <p className="text-sm text-muted-foreground">Pending Today</p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-medical-100 rounded-full mb-2">
                <User className="h-6 w-6 text-medical-600" />
              </div>
              <div className="text-2xl font-bold">
                {upcomingAppointments.length}
              </div>
              <p className="text-sm text-muted-foreground">
                Upcoming Appointments
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Decline Appointment Sheet */}
      <Sheet open={isDeclineSheetOpen} onOpenChange={setIsDeclineSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Decline Appointment</SheetTitle>
            <SheetDescription>
              Please provide a reason for declining this appointment.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="reason">Reason for declining</Label>
              <Textarea
                id="reason"
                placeholder="Please explain why you need to decline this appointment..."
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                className="mt-2"
              />
            </div>
          </div>
          <SheetFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsDeclineSheetOpen(false);
                setDeclineReason("");
                setSelectedAppointmentId("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeclineAppointment}
              disabled={!declineReason.trim()}
            >
              Decline Appointment
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Appointment Details Sheet */}
      <Sheet
        open={isAppointmentSheetOpen}
        onOpenChange={setIsAppointmentSheetOpen}
      >
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Appointment Details</SheetTitle>
            <SheetDescription>
              View and manage appointment information
            </SheetDescription>
          </SheetHeader>
          {selectedAppointment && (
            <div className="space-y-4 py-4">
              <div className="grid gap-4">
                <div>
                  <Label className="text-sm font-medium">Date & Time</Label>
                  <p className="text-sm text-muted-foreground mt-1">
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
                  <Label className="text-sm font-medium">Type</Label>
                  <p className="text-sm text-muted-foreground mt-1 capitalize">
                    {selectedAppointment.type}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Duration</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {selectedAppointment.duration} minutes
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Patient ID</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {selectedAppointment.patientId}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Status</Label>
                  <span
                    className={`inline-block px-2 py-1 rounded-full text-xs mt-1 ${
                      selectedAppointment.status === "confirmed"
                        ? "bg-success-100 text-success-700"
                        : selectedAppointment.status === "scheduled"
                        ? "bg-warning-100 text-warning-700"
                        : "bg-muted-100 text-muted-700"
                    }`}
                  >
                    {selectedAppointment.status}
                  </span>
                </div>
                {selectedAppointment.notes && (
                  <div>
                    <Label className="text-sm font-medium">Notes</Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedAppointment.notes}
                    </p>
                  </div>
                )}
              </div>

              {selectedAppointment.status === "scheduled" && (
                <div className="flex gap-2 pt-4">
                  <Button
                    className="flex-1"
                    onClick={() => {
                      handleAcceptAppointment(
                        selectedAppointment.appointmentId
                      );
                      setIsAppointmentSheetOpen(false);
                    }}
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Accept
                  </Button>
                  <Button
                    className="flex-1"
                    variant="destructive"
                    onClick={() => {
                      setIsAppointmentSheetOpen(false);
                      openDeclineSheet(selectedAppointment.appointmentId);
                    }}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Decline
                  </Button>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Complete Appointment Sheet */}
      <Sheet open={isCompletionSheetOpen} onOpenChange={setIsCompletionSheetOpen}>
        <SheetContent className="w-96 overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Complete Appointment</SheetTitle>
            <SheetDescription>
              Fill in the session details to complete this appointment.
            </SheetDescription>
          </SheetHeader>
          {completingAppointment && (
            <div className="space-y-6 py-6">
              {/* Appointment Info */}
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Appointment Details</h4>
                <div className="space-y-1 text-sm">
                  <p><span className="font-medium">Patient ID:</span> {completingAppointment.patientId.slice(-8)}</p>
                  <p><span className="font-medium">Type:</span> {completingAppointment.type}</p>
                  <p><span className="font-medium">Duration:</span> {completingAppointment.duration} minutes</p>
                  <p><span className="font-medium">Date:</span> {new Date(completingAppointment.appointmentDate).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Session Details Form */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="diagnosis">Diagnosis</Label>
                  <Textarea
                    id="diagnosis"
                    placeholder="Enter diagnosis or findings..."
                    value={sessionDiagnosis}
                    onChange={(e) => setSessionDiagnosis(e.target.value)}
                    className="mt-2"
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="session-notes">Session Notes</Label>
                  <Textarea
                    id="session-notes"
                    placeholder="Enter detailed session notes..."
                    value={sessionNotes}
                    onChange={(e) => setSessionNotes(e.target.value)}
                    className="mt-2"
                    rows={4}
                  />
                </div>

                <div>
                  <Label htmlFor="medications">Medications Prescribed</Label>
                  <Textarea
                    id="medications"
                    placeholder="List any medications prescribed..."
                    value={medications}
                    onChange={(e) => setMedications(e.target.value)}
                    className="mt-2"
                    rows={3}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="follow-up"
                    checked={followUpRequired}
                    onChange={(e) => setFollowUpRequired(e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="follow-up">Follow-up appointment required</Label>
                </div>
              </div>
            </div>
          )}
          <SheetFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsCompletionSheetOpen(false);
                setCompletingAppointment(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCompleteAppointment}
              disabled={!sessionDiagnosis.trim() || !sessionNotes.trim()}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Complete Appointment
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
