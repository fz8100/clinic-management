"use client";

import React, { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import moment from "moment";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useCreateAppointmentMutation } from "@/store/api/appointmentsApi";
import { useGetAvailableSlotsQuery } from "@/store/api/staffAvailabilityApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChevronLeft,
  Calendar,
  Clock,
  User,
  UserCheck,
  Plus,
  Loader2,
} from "lucide-react";

// Form validation schema
const appointmentSchema = z.object({
  patientId: z.string().uuid("Please select a patient"),
  staffId: z.string().uuid("Please select a staff member"),
  appointmentDate: z.string().min(1, "Please select a date and time"),
  duration: z.number().min(15, "Minimum duration is 15 minutes").max(480, "Maximum duration is 8 hours"),
  type: z.enum(["consultation", "checkup", "procedure", "follow-up"], {
    required_error: "Please select appointment type",
  }),
  notes: z.string().optional(),
});

type AppointmentFormData = z.infer<typeof appointmentSchema>;

export default function NewAppointmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);

  // Get URL parameters
  const initialDate = searchParams.get("date") || moment().format("YYYY-MM-DD");
  const initialTime = searchParams.get("time") || "09:00";
  const initialDuration = searchParams.get("duration") || "30";
  const initialStaffId = searchParams.get("staffId") || "";

  const [selectedStaff, setSelectedStaff] = useState(initialStaffId);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [showAvailability, setShowAvailability] = useState(false);

  const [createAppointment, { isLoading: isCreating }] = useCreateAppointmentMutation();

  // Fetch data - moved before conditional return
  const { data: staffData } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    { skip: !clinicId }
  );

  const { data: patientsData } = useGetPatientsQuery(
    { clinicId: clinicId || "" },
    { skip: !clinicId }
  );

  const { data: availableSlotsData, refetch: refetchAvailableSlots } = useGetAvailableSlotsQuery(
    {
      staffId: selectedStaff,
      date: selectedDate,
      duration: parseInt(initialDuration),
    },
    {
      skip: !selectedStaff || !selectedDate,
    }
  );

  // Filter staff members only
  const staffMembers = useMemo(() => {
    return staffData?.users?.filter(user => user.role === 'staff') || [];
  }, [staffData]);

  // Form setup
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
      staffId: initialStaffId,
      appointmentDate: `${initialDate}T${initialTime}:00`,
      duration: parseInt(initialDuration),
      type: "consultation",
      notes: "",
    },
  });

  const watchedStaffId = watch("staffId");
  const watchedDuration = watch("duration");

  // Update selected staff and refetch availability when staff changes
  React.useEffect(() => {
    if (watchedStaffId !== selectedStaff) {
      setSelectedStaff(watchedStaffId);
    }
  }, [watchedStaffId, selectedStaff]);

  // Refetch available slots when duration changes
  React.useEffect(() => {
    if (selectedStaff && selectedDate) {
      refetchAvailableSlots();
    }
  }, [watchedDuration, selectedStaff, selectedDate, refetchAvailableSlots]);

  // Generate time slots for quick selection (15-minute intervals from 8 AM to 8 PM)
  const quickTimeSlots = useMemo(() => {
    const slots = [];
    for (let hour = 8; hour < 20; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const time = moment().hour(hour).minute(minute).format("HH:mm");
        slots.push({
          value: time,
          label: moment().hour(hour).minute(minute).format("h:mm A"),
        });
      }
    }
    return slots;
  }, []);

  // Redirect if not clinic admin
  if (userRole !== "clinic_admin") {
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

  const handleDateChange = (newDate: string) => {
    setSelectedDate(newDate);
    setValue("appointmentDate", `${newDate}T09:00:00`);
  };

  const handleTimeSlotSelect = (slot: { startTime: string; endTime: string; duration: number }) => {
    setValue("appointmentDate", `${selectedDate}T${slot.startTime}:00`);
    setValue("duration", slot.duration);
  };

  const onSubmit = async (data: AppointmentFormData) => {
    try {
      await createAppointment({
        ...data,
        clinicId: clinicId!,
      }).unwrap();

      // Redirect back to appointments page
      router.push("/dashboard/clinic-admin/appointments");
    } catch (error) {
      console.error("Failed to create appointment:", error);
      // Handle error (show toast, etc.)
    }
  };

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Breadcrumb */}
      <div className="flex items-center space-x-2 text-sm">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="p-0 h-auto font-normal text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="mr-1 h-4 w-4" />
          Back to Appointments
        </Button>
        <span className="text-muted-foreground">/</span>
        <span className="text-foreground font-medium">New Appointment</span>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Create New Appointment</h1>
        <p className="text-muted-foreground">
          Schedule a new appointment for a patient with available staff
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appointment Form */}
        <Card>
          <CardHeader>
            <CardTitle>Appointment Details</CardTitle>
            <CardDescription>
              Fill in the appointment information below
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Patient Selection */}
              <div className="space-y-2">
                <Label htmlFor="patientId">Patient</Label>
                <Select
                  value={watch("patientId")}
                  onValueChange={(value) => setValue("patientId", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a patient" />
                  </SelectTrigger>
                  <SelectContent>
                    {patientsData?.patients?.map((patient) => (
                      <SelectItem key={patient.patientId} value={patient.patientId}>
                        {patient.firstName} {patient.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.patientId && (
                  <p className="text-sm text-red-500">{errors.patientId.message}</p>
                )}
              </div>

              {/* Staff Selection */}
              <div className="space-y-2">
                <Label htmlFor="staffId">Staff Member</Label>
                <Select
                  value={watch("staffId")}
                  onValueChange={(value) => setValue("staffId", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a staff member" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffMembers.map((staff) => (
                      <SelectItem key={staff.userId} value={staff.userId}>
                        {staff.firstName} {staff.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.staffId && (
                  <p className="text-sm text-red-500">{errors.staffId.message}</p>
                )}
              </div>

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
                  <p className="text-sm text-red-500">{errors.appointmentDate.message}</p>
                )}
              </div>

              {/* Duration */}
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Select
                  value={watch("duration").toString()}
                  onValueChange={(value) => setValue("duration", parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="45">45 minutes</SelectItem>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="90">1.5 hours</SelectItem>
                    <SelectItem value="120">2 hours</SelectItem>
                  </SelectContent>
                </Select>
                {errors.duration && (
                  <p className="text-sm text-red-500">{errors.duration.message}</p>
                )}
              </div>

              {/* Appointment Type */}
              <div className="space-y-2">
                <Label htmlFor="type">Appointment Type</Label>
                <Select
                  value={watch("type")}
                  onValueChange={(value: any) => setValue("type", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="consultation">Consultation</SelectItem>
                    <SelectItem value="checkup">Checkup</SelectItem>
                    <SelectItem value="procedure">Procedure</SelectItem>
                    <SelectItem value="follow-up">Follow-up</SelectItem>
                  </SelectContent>
                </Select>
                {errors.type && (
                  <p className="text-sm text-red-500">{errors.type.message}</p>
                )}
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <textarea
                  {...register("notes")}
                  className="w-full min-h-[80px] px-3 py-2 border border-input rounded-md text-sm"
                  placeholder="Add any additional notes..."
                />
              </div>

              <div className="flex space-x-2">
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Appointment
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Staff Availability */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5" />
              <span>Staff Availability</span>
            </CardTitle>
            <CardDescription>
              {selectedStaff && selectedDate
                ? `Available slots for ${selectedDate}`
                : "Select staff and date to view availability"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedStaff && selectedDate ? (
              <div className="space-y-4">
                {availableSlotsData?.availableSlots.length ? (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Click on a time slot to select it:
                    </p>
                    <div className="grid gap-2 max-h-64 overflow-y-auto">
                      {availableSlotsData.availableSlots.map((slot, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          onClick={() => handleTimeSlotSelect(slot)}
                          className="justify-start text-left h-auto py-2"
                        >
                          <div>
                            <div className="font-medium">
                              {moment(slot.startTime, "HH:mm").format("h:mm A")} -{" "}
                              {moment(slot.endTime, "HH:mm").format("h:mm A")}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {slot.duration} minutes
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="mx-auto h-8 w-8 text-muted-foreground" />
                    <p className="mt-2 text-sm text-muted-foreground">
                      No available slots for this date
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Try selecting a different date or staff member
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <User className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  Select staff member and date to view availability
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}