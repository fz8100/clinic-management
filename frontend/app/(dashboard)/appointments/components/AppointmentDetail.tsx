"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useGetPatientByIdQuery,
  useGetPatientsQuery,
} from "@/store/api/patientsApi";
import { Appointment, AppointmentFormData, appointmentSchema } from "../types";
import { useUpdateAppointmentMutation } from "@/store/api/appointmentsApi";
import { useToast } from "@/hooks/useToast";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Badge,
} from "@/components/ui/badge";
import {
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  MapPin,
  FileText,
  Edit3,
  X,
  Check,
  RefreshCw,
  Activity,
  Stethoscope,
  Users,
  CalendarDays,
} from "lucide-react";
import moment from "moment";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { AppointmentSOAPNotes } from "@/components/appointments/AppointmentSOAPNotes";

export interface AppointmentDetailProps {
  viewSidebarOpen: boolean;
  setViewSidebarOpen: (open: boolean) => void;
  appointment?: Appointment | undefined;
}

const AppointmentDetail = ({
  viewSidebarOpen,
  setViewSidebarOpen,
  appointment,
}: AppointmentDetailProps) => {
  const [updateAppointment, { isLoading: isUpdating }] = useUpdateAppointmentMutation();
  const { toast } = useToast();
  const router = useRouter();

  const [selectedDate, setSelectedDate] = useState("");
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const getTimeFromDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const formattedDate = date.toISOString().split("T")[0];
    const formattedTime = date.toTimeString().split(" ")[0];
    return `${formattedDate}T${formattedTime}:00`;
  };

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      patientId: "",
      staffId: "",
      appointmentDate: "",
      duration: 15,
      type: "consultation",
      notes: "",
    },
  });

  // Initialize form values when appointment changes
  useEffect(() => {
    if (appointment) {
      const formattedDateTime = getTimeFromDate(appointment.appointmentDate);
      const date = new Date(appointment.appointmentDate);
      const formattedDate = date.toISOString().split("T")[0];
      
      setSelectedDate(formattedDate);
      setValue("patientId", appointment.patientId);
      setValue("staffId", appointment.staffId);
      setValue("appointmentDate", formattedDateTime);
      setValue("duration", parseInt(appointment.duration.toString()));
      setValue("type", appointment.type);
      setValue("notes", appointment.notes || "");
    }
  }, [appointment, setValue]);

  const formatAppointmentDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatAppointmentTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "confirmed":
        return "default";
      case "scheduled":
        return "secondary";
      case "completed":
        return "outline";
      case "cancelled":
        return "destructive";
      case "in-progress":
        return "default";
      default:
        return "secondary";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "text-blue-600 bg-blue-50 border-blue-200";
      case "scheduled":
        return "text-yellow-600 bg-yellow-50 border-yellow-200";
      case "completed":
        return "text-green-600 bg-green-50 border-green-200";
      case "cancelled":
        return "text-red-600 bg-red-50 border-red-200";
      case "in-progress":
        return "text-purple-600 bg-purple-50 border-purple-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const onSubmit = async (data: AppointmentFormData) => {
    try {
      await updateAppointment({
        appointmentId: appointment?.appointmentId || "",
        data: { ...data },
      }).unwrap();
      toast.success("Appointment rescheduled successfully");
      setIsRescheduling(false);
    } catch (error) {
      toast.error("Failed to reschedule appointment");
    }
  };

  const { data: patientData, isLoading: isLoadingPatient } =
    useGetPatientByIdQuery(appointment?.patientId || "", {
      skip: !appointment?.patientId,
    });

  const cancelAppointment = async () => {
    if (!appointment) return;
    setIsCancelling(true);
    try {
      await updateAppointment({
        appointmentId: appointment?.appointmentId ?? "",
        data: {
          status: "cancelled",
        },
      }).unwrap();
      toast.success("Appointment cancelled successfully");
      setViewSidebarOpen(false);
    } catch (error) {
      toast.error("Appointment could not be cancelled");
      console.error("Failed to cancel appointment:", error);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDateChange = (newDate: string) => {
    setSelectedDate(newDate);
    setValue("appointmentDate", `${newDate}T09:00:00`);
  };

  const handleRescheduleClick = () => {
    setIsRescheduling(true);
  };

  return (
    <>
      {/* Modernized Appointment Details Sidebar */}
      <Sheet open={viewSidebarOpen} onOpenChange={setViewSidebarOpen}>
        <SheetContent side="right" className="w-[480px] overflow-y-auto bg-gradient-to-b from-white to-gray-50/50">
          <SheetHeader className="pb-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
                <Stethoscope className="h-5 w-5 text-white" />
              </div>
              <div>
                <SheetTitle className="text-xl font-bold text-gray-900">
                  Appointment Details
                </SheetTitle>
                <SheetDescription className="text-gray-600">
                  {appointment ? formatAppointmentDate(appointment.appointmentDate) : "Loading appointment information..."}
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {!isRescheduling && appointment && (
            <div className="mt-6 space-y-6">
              {/* Status Badge */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Activity className="h-5 w-5 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700">Status</span>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-semibold border ${getStatusColor(appointment.status)}`}>
                  {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                </div>
              </div>

              {/* Quick Info Cards */}
              <div className="grid grid-cols-1 gap-4">
                {/* Date & Time Card */}
                <Card className="border-0 shadow-md bg-gradient-to-br from-cyan-50 to-cyan-100/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-cyan-500 rounded-xl">
                        <Calendar className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">
                          {formatAppointmentDate(appointment.appointmentDate)}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            <span>{formatAppointmentTime(appointment.appointmentDate)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <CalendarDays className="h-4 w-4" />
                            <span>{appointment.duration} mins</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Appointment Type Card */}
                <Card className="border-0 shadow-md bg-gradient-to-br from-purple-50 to-purple-100/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-purple-500 rounded-xl">
                        <FileText className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1 capitalize">
                          {appointment.type}
                        </h3>
                        <p className="text-sm text-gray-600">
                          Appointment Type
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Patient Information Card */}
              {patientData && (
                <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-blue-50/30">
                  <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-t-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-bold">
                          Patient Information
                        </CardTitle>
                        <CardDescription className="text-blue-100">
                          {patientData.patient.firstName} {patientData.patient.lastName}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 gap-4">
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <Mail className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="text-xs text-gray-500 uppercase tracking-wide">Email</p>
                          <p className="text-sm font-medium text-gray-900">{patientData.patient.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <Phone className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="text-xs text-gray-500 uppercase tracking-wide">Phone</p>
                          <p className="text-sm font-medium text-gray-900">{patientData.patient.phoneNumber}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <CalendarDays className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="text-xs text-gray-500 uppercase tracking-wide">Date of Birth</p>
                          <p className="text-sm font-medium text-gray-900">
                            {new Date(patientData.patient.dateOfBirth).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Notes Section */}
              {appointment.notes && (
                <Card className="border-0 shadow-md bg-gradient-to-br from-amber-50 to-orange-50/50">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-amber-500 rounded-lg mt-1">
                        <FileText className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-2">Notes</h3>
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {appointment.notes}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* SOAP Notes Section */}
              <div className="mt-6">
                <AppointmentSOAPNotes
                  appointmentId={appointment.appointmentId}
                  patientId={appointment.patientId}
                  isCompleted={appointment.status === 'completed'}
                  canEdit={appointment.status !== 'cancelled'}
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {!isRescheduling && appointment && (
            <div className="mt-8 p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Quick Actions
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={handleRescheduleClick}
                  className="h-12 bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
                  disabled={isUpdating}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reschedule
                </Button>
                <Button
                  onClick={cancelAppointment}
                  variant="outline"
                  className="h-12 border-2 border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 font-semibold rounded-lg transition-all duration-300"
                  disabled={isCancelling}
                >
                  {isCancelling ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <X className="h-4 w-4 mr-2" />
                  )}
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Reschedule Form */}
          {isRescheduling && (
            <div className="mt-6">
              <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-indigo-50/30">
                <CardHeader className="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-t-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                      <Edit3 className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold">
                        Reschedule Appointment
                      </CardTitle>
                      <CardDescription className="text-indigo-100">
                        Select a new date and time for this appointment
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    {/* Date Selection */}
                    <div className="space-y-2">
                      <Label htmlFor="date" className="text-sm font-semibold text-gray-700">
                        New Date
                      </Label>
                      <Input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => handleDateChange(e.target.value)}
                        min={moment().format("YYYY-MM-DD")}
                        className="h-12 border-2 border-gray-200 rounded-lg focus:border-indigo-500 transition-colors"
                      />
                    </div>

                    {/* Time Selection */}
                    <div className="space-y-2">
                      <Label htmlFor="appointmentDate" className="text-sm font-semibold text-gray-700">
                        New Time
                      </Label>
                      <Input
                        type="datetime-local"
                        {...register("appointmentDate")}
                        min={moment().format("YYYY-MM-DDTHH:mm")}
                        className="h-12 border-2 border-gray-200 rounded-lg focus:border-indigo-500 transition-colors"
                      />
                      {errors.appointmentDate && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <X className="h-3 w-3" />
                          {errors.appointmentDate.message}
                        </p>
                      )}
                    </div>

                    {/* Duration */}
                    <div className="space-y-2">
                      <Label htmlFor="duration" className="text-sm font-semibold text-gray-700">
                        Duration
                      </Label>
                      <Select
                        value={watch("duration").toString()}
                        onValueChange={(value) => setValue("duration", parseInt(value))}
                      >
                        <SelectTrigger className="h-12 border-2 border-gray-200 rounded-lg focus:border-indigo-500">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">10 minutes</SelectItem>
                          <SelectItem value="15">15 minutes</SelectItem>
                          <SelectItem value="30">30 minutes</SelectItem>
                          <SelectItem value="45">45 minutes</SelectItem>
                          <SelectItem value="60">1 hour</SelectItem>
                          <SelectItem value="90">1.5 hours</SelectItem>
                          <SelectItem value="120">2 hours</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.duration && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <X className="h-3 w-3" />
                          {errors.duration.message}
                        </p>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-200">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsRescheduling(false)}
                        className="h-12 border-2 border-gray-200 text-gray-600 hover:bg-gray-50 font-semibold rounded-lg transition-all duration-300"
                      >
                        <X className="h-4 w-4 mr-2" />
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        className="h-12 bg-gradient-to-br from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
                        disabled={isUpdating}
                      >
                        {isUpdating ? (
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4 mr-2" />
                        )}
                        Update Appointment
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
};

export default AppointmentDetail;
