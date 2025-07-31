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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import moment from "moment";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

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
    });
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
      {/* View Appointment Sidebar */}
      <Sheet open={viewSidebarOpen} onOpenChange={setViewSidebarOpen}>
        <SheetContent side="right" className="w-96 overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Appointment Details</SheetTitle>
            <SheetDescription>
              View detailed information about this appointment
            </SheetDescription>
          </SheetHeader>

          {!isRescheduling && (
            <div className="mt-6 space-y-6">
              {/* Patient Information */}
              <div>
                {/* Patient Contact Information */}
                <h2 className="text-md font-semibold text-gray-800">
                  Patient Information{" "}
                </h2>
                {patientData && (
                  <div className="grid grid-cols-2 gap-4 bg-gray-100 rounded-md p-2">
                    <div className="p-2 rounded-md">
                      <h3 className="text-sm font-bold text-gray-700">Patient</h3>
                      <p className="text-sm text-gray-600">
                        {patientData
                          ? `${patientData?.patient?.firstName} ${patientData?.patient?.lastName}`
                          : "Loading..."}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-700">Email</h3>
                      <p className="text-sm text-gray-600">
                        {patientData.patient.email}
                      </p>
                    </div>

                    <div className="px-2">
                      <h3 className="text-sm font-bold text-gray-700">Phone</h3>
                      <p className="text-sm text-gray-600">
                        {patientData.patient.phoneNumber}
                      </p>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-gray-700">
                        Date of Birth
                      </h3>
                      <p className="text-sm text-gray-600">
                        {patientData
                          ? new Date(
                              patientData.patient.dateOfBirth
                            ).toLocaleDateString()
                          : ""}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <h2 className="text-md font-semibold text-gray-800">
                Appointment Information{" "}
              </h2>
              <div className="grid grid-cols-2 gap-4 bg-gray-100 rounded-md p-2">
                {/* Appointment Date & Time */}
                <div>
                  <h3 className="text-sm font-bold text-gray-700">Date</h3>
                  <p className="text-sm text-gray-600">
                    {appointment
                      ? formatAppointmentDate(appointment.appointmentDate)
                      : "Loading..."}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-gray-700">Time</h3>
                  <p className="text-sm text-gray-600">
                    {appointment
                      ? formatAppointmentTime(appointment.appointmentDate)
                      : "Loading..."}
                  </p>
                </div>

                {/* Duration */}
                <div>
                  <h3 className="text-sm font-bold text-gray-700">Duration</h3>
                  <p className="text-sm text-gray-600">
                    {appointment
                      ? `${appointment.duration} minutes`
                      : "Loading..."}
                  </p>
                </div>

                {/* Type */}
                <div>
                  <h3 className="text-sm font-bold text-gray-700">Type</h3>
                  <p className="text-sm text-gray-600 capitalize">
                    {appointment?.type || "Loading..."}
                  </p>
                </div>

                {/* Status */}
                <div>
                  <h3 className="text-sm font-bold text-gray-700">Status</h3>
                  <p className="text-sm text-gray-600 capitalize">
                    {appointment?.status || "Loading..."}
                  </p>
                </div>

                {/* Notes */}
                {appointment?.notes && (
                  <div>
                    <h3 className="text-sm font-bold text-gray-700">Notes</h3>
                    <p className="text-sm text-gray-600">{appointment.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          {!isRescheduling ? (
            <div className="mt-6 flex gap-2 justify-center">
              <button
                onClick={handleRescheduleClick}
                className="px-4 flex py-2 bg-gray-100 text-center text-gray-600 hover:bg-gray-300 rounded-md hover:bg-blue-700 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 16 16"
                  fill="blue"
                  className="size-4 self-center"
                >
                  <path
                    fillRule="evenodd"
                    d="M13.836 2.477a.75.75 0 0 1 .75.75v3.182a.75.75 0 0 1-.75.75h-3.182a.75.75 0 0 1 0-1.5h1.37l-.84-.841a4.5 4.5 0 0 0-7.08.932.75.75 0 0 1-1.3-.75 6 6 0 0 1 9.44-1.242l.842.84V3.227a.75.75 0 0 1 .75-.75Zm-.911 7.5A.75.75 0 0 1 13.199 11a6 6 0 0 1-9.44 1.241l-.84-.84v1.371a.75.75 0 0 1-1.5 0V9.591a.75.75 0 0 1 .75-.75H5.35a.75.75 0 0 1 0 1.5H3.98l.841.841a4.5 4.5 0 0 0 7.08-.932.75.75 0 0 1 1.025-.273Z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="ml-1">Reschedule</span>
              </button>
              <button
                onClick={cancelAppointment}
                className="px-4 flex py-2 bg-gray-100 text-gray-600 hover:bg-gray-300 rounded-md hover:bg-blue-700 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.25}
                  stroke="#c45050"
                  className="size-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
                <span className="ml-1">Cancel</span>
              </button>
            </div>
          ) : (
            <div className="mt-6 flex justify-center">
              <button
                onClick={handleSubmit(onSubmit)}
                className="px-6 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors"
              >
                OK
              </button>
            </div>
          )}
          {isRescheduling && (
            <div className="mt-4 text-sm text-gray-500">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <h2 className="text-md font-semibold text-gray-800 mb-4">
                  Reschedule Appointment
                </h2>
                
                {/* Date Selection */}
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    min={moment().format("YYYY-MM-DD")}
                  />
                </div>

                {/* Time Selection */}
                <div className="space-y-2">
                  <Label htmlFor="appointmentDate">Time</Label>
                  <Input
                    type="datetime-local"
                    {...register("appointmentDate")}
                    min={moment().format("YYYY-MM-DDTHH:mm")}
                  />
                  {errors.appointmentDate && (
                    <p className="text-sm text-red-500">
                      {errors.appointmentDate.message}
                    </p>
                  )}
                </div>

                {/* Duration */}
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Select
                    value={watch("duration").toString()}
                    onValueChange={(value) =>
                      setValue("duration", parseInt(value))
                    }
                  >
                    <SelectTrigger>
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
                    <p className="text-sm text-red-500">
                      {errors.duration.message}
                    </p>
                  )}
                </div>
              </form>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
};

export default AppointmentDetail;
