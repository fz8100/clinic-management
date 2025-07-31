"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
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
  Stethoscope,
  TrendingUp,
  Users
} from "lucide-react";
import { useToast } from "@/hooks/useToast";
import DeclineAppointmentModal from "./modals/decline-appointment";
import AppointmentDetail from "../clinic-admin/appointments/appoinment-detail/page";
import AppointmentDetailsModal from "./modals/appointment-details";
import { ModernPageHeader, ModernSectionCard, ModernStatsCard } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme } from '@/lib/designSystem';

export default function StaffDashboard() {
  const router = useRouter();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );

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
          <div className="inline-flex p-4 rounded-full bg-red-100 mb-4">
            <UserCheck className="h-12 w-12 text-red-500" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Access Denied
          </h3>
          <p className="text-gray-600">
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
          completedAt: new Date().toISOString(),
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
      {/* Modern Header */}
      <ModernPageHeader
        title="My Dashboard"
        description={`Welcome back, Dr. ${user?.lastName}. Here's your schedule and performance overview for today.`}
        icon={Stethoscope}
        variant="primary"
        stats={[
          { label: "Today's Appointments", value: todayAppointments.length },
          { label: "Completion Rate", value: `${completionRate}%` }
        ]}
      />

      {/* Modern Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <ModernStatsCard
          title="Today's Appointments"
          value={todayAppointments.length}
          description={`${pendingToday} pending, ${completedToday} completed`}
          icon={Calendar}
          variant="primary"
          trend={{ value: `${pendingToday > 0 ? `+${pendingToday}` : '0'} pending`, isPositive: pendingToday === 0 }}
        />

        <ModernStatsCard
          title="Weekly Appointments"
          value={assignedAppointments.length}
          description="Assigned this week"
          icon={Users}
          variant="success"
          trend={{ value: `${acceptedAppointments.length} accepted`, isPositive: true }}
        />

        <ModernStatsCard
          title="Completion Rate"
          value={`${completionRate}%`}
          description={`${acceptedAppointments.length} of ${assignedAppointments.length} accepted`}
          icon={CheckCircle}
          variant="info"
          trend={{ value: completionRate > 80 ? "Excellent" : "Good", isPositive: completionRate > 80 }}
        />

        <ModernStatsCard
          title="Next Appointment"
          value={nextAppointment
            ? new Date(nextAppointment.appointmentDate).toLocaleTimeString(
                "en-US",
                {
                  hour: "2-digit",
                  minute: "2-digit",
                }
              )
            : "None"}
          description={nextAppointment
            ? `${
                new Date(nextAppointment.appointmentDate).toDateString() ===
                new Date().toDateString()
                  ? "Today"
                  : new Date(
                      nextAppointment.appointmentDate
                    ).toLocaleDateString()
              }`
            : "No scheduled appointments"}
          icon={Clock}
          variant="warning"
        />
      </div>

      {/* Modern Today's Schedule */}
      <ModernSectionCard
        title="Today's Schedule"
        description={new Date().toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
        icon={Calendar}
        variant="primary"
      >
        {todayAppointments.length === 0 ? (
          <div className="text-center py-12">
            <div className="inline-flex p-4 rounded-full bg-blue-100 mb-4">
              <Calendar className="h-16 w-16 text-blue-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              No appointments today
            </h3>
            <p className="text-gray-600">Enjoy your day off!</p>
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
                  className="group relative flex items-center justify-between p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5"
                >
                  <div className="flex items-center space-x-4">
                    <div className="flex flex-col items-center p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl text-white shadow-lg">
                      <Clock className="h-4 w-4" />
                      <span className="text-xs font-bold mt-1">
                        {new Date(
                          appointment.appointmentDate
                        ).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">
                        Patient ID: {appointment.patientId.slice(-8)}
                      </p>
                      <p className="text-sm text-gray-600 capitalize">
                        {appointment.type} • {appointment.duration} minutes
                      </p>
                      {appointment.notes && (
                        <p className="text-sm text-gray-500 mt-1">
                          {appointment.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm ${
                        appointment.status === "completed"
                          ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                          : appointment.status === "in-progress"
                          ? "bg-blue-100 text-blue-700 border border-blue-200"
                          : appointment.status === "cancelled"
                          ? "bg-red-100 text-red-700 border border-red-200"
                          : appointment.status === "confirmed"
                          ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                          : "bg-amber-100 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {appointment.status}
                    </span>
                    {appointment.status === "scheduled" && (
                      <>
                        <Button
                          size="sm"
                          className="bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 border-0 shadow-lg text-white"
                          onClick={() =>
                            handleAcceptAppointment(appointment.appointmentId)
                          }
                        >
                          <Check className="h-3 w-3 mr-1" />
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          className="bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 border-0 shadow-lg text-white"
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
                        className="bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 border-0 shadow-lg text-white"
                        onClick={() => openCompletionSheet(appointment)}
                      >
                        Complete
                      </Button>
                    )}
                    {appointment.status === "in-progress" && (
                      <Button 
                        size="sm" 
                        className="bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 border-0 shadow-lg text-white"
                      >
                        Complete
                      </Button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </ModernSectionCard>

      {/* Upcoming Appointments & Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Modern Upcoming Appointments */}
        <ModernSectionCard
          title="Upcoming Appointments"
          description="Your schedule for the next few days"
          icon={Calendar}
          variant="secondary"
        >
          {upcomingAppointments.length === 0 ? (
            <div className="text-center py-8">
              <div className="inline-flex p-4 rounded-full bg-purple-100 mb-4">
                <Calendar className="h-12 w-12 text-purple-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No upcoming appointments
              </h3>
              <p className="text-gray-600">Your upcoming schedule will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingAppointments.map((appointment) => (
                <div
                  key={appointment.appointmentId}
                  className="group relative flex items-center justify-between p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                  onClick={() => openAppointmentDetails(appointment)}
                >
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl text-white shadow-lg">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">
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
                      <p className="text-sm text-gray-600 capitalize">
                        {appointment.type} • Patient ID:{" "}
                        {appointment.patientId.slice(-8)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm ${
                      appointment.status === "confirmed"
                        ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                        : appointment.status === "scheduled"
                        ? "bg-amber-100 text-amber-700 border border-amber-200"
                        : "bg-gray-100 text-gray-700 border border-gray-200"
                    }`}
                  >
                    {appointment.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </ModernSectionCard>

        {/* Modern Quick Actions */}
        <ModernSectionCard
          title="Quick Actions"
          description="Common tasks and settings"
          icon={Activity}
          variant="success"
        >
          <div className="grid gap-4">
            <Button
              className="justify-start h-14 bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => router.push("/staff/availability")}
            >
              <div className="p-2 bg-white/20 rounded-lg mr-3 backdrop-blur-sm">
                <Activity className="h-5 w-5" />
              </div>
              <span className="font-semibold">Update Availability</span>
            </Button>
            <Button
              className="justify-start h-14 bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => router.push("/staff/appointments")}
            >
              <div className="p-2 bg-white/20 rounded-lg mr-3 backdrop-blur-sm">
                <Calendar className="h-5 w-5" />
              </div>
              <span className="font-semibold">View All Appointments</span>
            </Button>
            <Button
              className="justify-start h-14 bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => router.push("/staff/patients")}
            >
              <div className="p-2 bg-white/20 rounded-lg mr-3 backdrop-blur-sm">
                <Users className="h-5 w-5" />
              </div>
              <span className="font-semibold">My Patients</span>
            </Button>
          </div>
        </ModernSectionCard>
      </div>

      {/* Modern Daily Summary */}
      <ModernSectionCard
        title="Daily Summary"
        description="Your performance and activity summary"
        icon={TrendingUp}
        variant="info"
      >
        <div className="grid gap-8 md:grid-cols-3">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl mb-4 shadow-lg">
              <CheckCircle className="h-8 w-8 text-white" />
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">{completedToday}</div>
            <p className="text-sm font-semibold text-gray-600">Completed Today</p>
          </div>
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl mb-4 shadow-lg">
              <AlertCircle className="h-8 w-8 text-white" />
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">{pendingToday}</div>
            <p className="text-sm font-semibold text-gray-600">Pending Today</p>
          </div>
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl mb-4 shadow-lg">
              <Users className="h-8 w-8 text-white" />
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              {upcomingAppointments.length}
            </div>
            <p className="text-sm font-semibold text-gray-600">
              Upcoming Appointments
            </p>
          </div>
        </div>
      </ModernSectionCard>

      <DeclineAppointmentModal
        isDeclineSheetOpen={isDeclineSheetOpen}
        setIsDeclineSheetOpen={() => setIsDeclineSheetOpen(false)}
        updateAppointment={updateAppointment}
        selectedAppointmentId={selectedAppointmentId}
        setSelectedAppointmentId={setSelectedAppointmentId}
      />

      <AppointmentDetailsModal
        isAppointmentSheetOpen={isAppointmentSheetOpen}
        setIsAppointmentSheetOpen={setIsAppointmentSheetOpen}
        selectedAppointment={selectedAppointment}
        handleAcceptAppointment={handleAcceptAppointment}
        openDeclineSheet={openDeclineSheet}
      />

      {/* Complete Appointment Sheet */}
      <Sheet
        open={isCompletionSheetOpen}
        onOpenChange={setIsCompletionSheetOpen}
      >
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
                  <p>
                    <span className="font-medium">Patient ID:</span>{" "}
                    {completingAppointment.patientId.slice(-8)}
                  </p>
                  <p>
                    <span className="font-medium">Type:</span>{" "}
                    {completingAppointment.type}
                  </p>
                  <p>
                    <span className="font-medium">Duration:</span>{" "}
                    {completingAppointment.duration} minutes
                  </p>
                  <p>
                    <span className="font-medium">Date:</span>{" "}
                    {new Date(
                      completingAppointment.appointmentDate
                    ).toLocaleDateString()}
                  </p>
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
                  <Label htmlFor="follow-up">
                    Follow-up appointment required
                  </Label>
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
