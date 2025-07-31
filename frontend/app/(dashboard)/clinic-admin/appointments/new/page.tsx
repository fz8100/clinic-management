"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import moment from "moment";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useCreateAppointmentMutation } from "@/store/api/appointmentsApi";
import {
  useGetAvailableSlotsQuery,
  useGetDailyOverviewQuery,
} from "@/store/api/staffAvailabilityApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
import { useGetPatientsQuery } from "@/store/api/patientsApi";
import { useToast } from "@/hooks/useToast";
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
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import {
  ChevronLeft,
  Calendar,
  Clock,
  User,
  UserCheck,
  Plus,
  Loader2,
} from "lucide-react";
import { AppointmentFormData, appointmentSchema } from "../types";

export default function NewAppointmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);

  // Get URL parameters
  const initialDate = searchParams.get("date") || moment().format("YYYY-MM-DD");
  const initialTime = searchParams.get("time") || "09:00";
  const initialDuration = searchParams.get("duration") || "30";
  const initialStaffId = searchParams.get("staffId") || "";
  const initialPatientId = searchParams.get("patientId") || "";

  const [selectedStaff, setSelectedStaff] = useState(initialStaffId);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [showAvailability, setShowAvailability] = useState(false);
  
  // Search states
  const [patientSearchQuery, setPatientSearchQuery] = useState("");
  const [staffSearchQuery, setStaffSearchQuery] = useState("");

  const [createAppointment, { isLoading: isCreating }] =
    useCreateAppointmentMutation();

  // Fetch data - moved before conditional return
  const { data: staffData } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    { skip: !clinicId }
  );

  const { data: patientsData } = useGetPatientsQuery(
    { clinicId: clinicId || "" },
    { skip: !clinicId }
  );

  const {
    data: availableSlotsData,
    refetch: refetchAvailableSlots,
    isLoading: isLoadingSlots,
    isError: isSlotsError,
    error: slotsError,
  } = useGetAvailableSlotsQuery(
    {
      staffId: selectedStaff,
      date: selectedDate,
      duration: parseInt(initialDuration),
    },
    {
      skip: !selectedStaff || !selectedDate,
    }
  );

  // Fetch daily overview for all staff
  const {
    data: dailyOverviewData,
    refetch: refetchDailyOverview,
    isLoading: isLoadingOverview,
    isError: isOverviewError,
    error: overviewError,
  } = useGetDailyOverviewQuery(
    {
      clinicId: clinicId!,
      date: selectedDate,
    },
    {
      skip: !clinicId || !selectedDate,
    }
  );

  // Filter staff members only
  const staffMembers = useMemo(() => {
    return staffData?.users?.filter((user) => user.role === "staff") || [];
  }, [staffData]);
  
  // Prepare dropdown options with built-in filtering
  const patientOptions = useMemo(() => {
    let patients = patientsData?.patients || [];
    
    // Filter patients based on search query
    if (patientSearchQuery && patientSearchQuery.length >= 2) {
      patients = patients.filter(patient => 
        `${patient.firstName} ${patient.lastName}`.toLowerCase().includes(patientSearchQuery.toLowerCase()) ||
        patient.email?.toLowerCase().includes(patientSearchQuery.toLowerCase()) ||
        patient.phoneNumber?.includes(patientSearchQuery)
      );
    }
    
    return patients.map(patient => ({
      value: patient.patientId,
      label: `${patient.firstName} ${patient.lastName}`,
      subtitle: patient.email || patient.phoneNumber || undefined
    }));
  }, [patientSearchQuery, patientsData?.patients]);
  
  const staffOptions = useMemo(() => {
    let staff = staffMembers;
    
    // Filter staff based on search query
    if (staffSearchQuery && staffSearchQuery.length >= 2) {
      staff = staffMembers.filter(member => 
        `${member.firstName} ${member.lastName}`.toLowerCase().includes(staffSearchQuery.toLowerCase()) ||
        member.email?.toLowerCase().includes(staffSearchQuery.toLowerCase()) ||
        member.specialization?.toLowerCase().includes(staffSearchQuery.toLowerCase())
      );
    }
    
    return staff.map(member => ({
      value: member.userId,
      label: `${member.firstName} ${member.lastName}`,
      subtitle: member.specialization || member.email || undefined
    }));
  }, [staffSearchQuery, staffMembers]);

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
      patientId: initialPatientId,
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
    // Refresh daily overview when date changes
    setTimeout(() => {
      refetchDailyOverview();
    }, 100);
  };

  const handleTimeSlotSelect = (slot: {
    startTime: string;
    endTime: string;
    duration: number;
  }) => {
    setValue("appointmentDate", `${selectedDate}T${slot.startTime}:00`);
    setValue("duration", slot.duration);
  };

  const onSubmit = async (data: AppointmentFormData) => {
    try {
      const patient = patientsData?.patients?.find(
        (patient) => patient.patientId === data?.patientId
      );
      const updatedData = {
        ...data,
        firstName: patient?.firstName,
        lastName: patient?.lastName,
      };
      const result = await createAppointment({
        ...updatedData,
        clinicId: clinicId!,
      }).unwrap();

      toast.success("Appointment created successfully!");

      // Redirect back to appointments page
      router.push("/clinic-admin/appointments");
    } catch (error: any) {
      console.error("Failed to create appointment:", error);
      toast.error(
        error.data?.error ||
          error.message ||
          "Failed to create appointment. Please try again."
      );
    }
  };

  return (
    <div className="flex-1 space-y-4 p-4">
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
        <h1 className="text-3xl font-bold text-foreground">
          Create New Appointment
        </h1>
        <p className="text-muted-foreground">
          Schedule a new appointment for a patient with available staff
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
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
                <SearchableDropdown
                  placeholder="Search and select a patient..."
                  options={patientOptions}
                  value={watch("patientId")}
                  onValueChange={(value) => setValue("patientId", value)}
                  onSearch={setPatientSearchQuery}
                  searchPlaceholder="Search by name, email, or phone..."
                  noOptionsText="No patients found"
                  minSearchLength={2}
                />
                {errors.patientId && (
                  <p className="text-sm text-red-500">
                    {errors.patientId.message}
                  </p>
                )}
              </div>

              {/* Staff Selection */}
              <div className="space-y-2">
                <Label htmlFor="staffId">Staff Member</Label>
                <SearchableDropdown
                  placeholder="Search and select a staff member..."
                  options={staffOptions}
                  value={watch("staffId")}
                  onValueChange={(value) => setValue("staffId", value)}
                  onSearch={setStaffSearchQuery}
                  searchPlaceholder="Search by name, email, or specialization..."
                  noOptionsText="No staff members found"
                  minSearchLength={2}
                />
                {errors.staffId && (
                  <p className="text-sm text-red-500">
                    {errors.staffId.message}
                  </p>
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

        {/* Daily Staff Availability Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Calendar className="h-5 w-5" />
                <span>Daily Staff Overview</span>
              </div>
              {selectedDate && !isLoadingOverview && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchDailyOverview()}
                  className="h-8"
                >
                  <svg
                    className="h-3 w-3 mr-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Refresh
                </Button>
              )}
            </CardTitle>
            <CardDescription>
              {selectedDate ? (
                <>
                  Staff availability for{" "}
                  {moment(selectedDate).format("dddd, MMMM Do, YYYY")}
                  {dailyOverviewData && (
                    <div className="mt-1 text-sm">
                      {dailyOverviewData.totalWithAvailability} of{" "}
                      {dailyOverviewData.totalStaff} staff have availability set
                    </div>
                  )}
                </>
              ) : (
                "Select a date to view all staff availability"
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedDate ? (
              <div className="space-y-4">
                {isLoadingOverview ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="flex items-center space-x-2">
                      <Loader2 className="h-6 w-6 animate-spin" />
                      <span className="text-sm text-muted-foreground">
                        Loading staff availability...
                      </span>
                    </div>
                  </div>
                ) : isOverviewError ? (
                  <div className="text-center py-8">
                    <div className="text-red-600 mb-2">
                      <Calendar className="mx-auto h-8 w-8" />
                    </div>
                    <p className="text-sm text-red-600 font-medium">
                      Failed to load staff overview
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {overviewError && "data" in overviewError
                        ? (overviewError.data as any)?.error ||
                          "Unknown error occurred"
                        : "Please try again or contact support"}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => refetchDailyOverview()}
                      className="mt-3"
                    >
                      Try Again
                    </Button>
                  </div>
                ) : dailyOverviewData?.staffOverview?.length ? (
                  <>
                    <div className="max-h-64 overflow-y-auto space-y-3">
                      {dailyOverviewData.staffOverview.map((staff) => (
                        <div
                          key={staff.staffId}
                          className={`border rounded-lg p-3 transition-all ${
                            selectedStaff === staff.staffId
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedStaff(staff.staffId);
                                  setValue("staffId", staff.staffId);
                                }}
                                className="p-0 h-auto hover:bg-transparent"
                              >
                                <h4 className="font-medium text-sm hover:text-primary">
                                  {staff.staffName}
                                </h4>
                              </Button>
                              {staff.specialization && (
                                <span className="text-xs bg-muted px-2 py-1 rounded">
                                  {staff.specialization}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center space-x-2">
                              {staff.totalAppointments > 0 && (
                                <span className="text-xs text-muted-foreground">
                                  {staff.totalAppointments} appts
                                </span>
                              )}
                              <div
                                className={`w-3 h-3 rounded-full ${
                                  staff.hasAvailabilitySet
                                    ? "bg-green-500"
                                    : "bg-gray-300"
                                }`}
                              />
                            </div>
                          </div>

                          {staff.hasAvailabilitySet ? (
                            <div className="space-y-2">
                              <div className="grid grid-cols-6 gap-1 text-xs">
                                {staff.hourlySchedule.map((slot, idx) => {
                                  const hour = parseInt(
                                    slot.hour.split(":")[0]
                                  );
                                  const displayHour =
                                    hour > 12
                                      ? hour - 12
                                      : hour === 0
                                      ? 12
                                      : hour;
                                  const ampm = hour >= 12 ? "PM" : "AM";

                                  return (
                                    <div
                                      key={idx}
                                      className={`p-1 text-center rounded text-xs font-medium ${
                                        slot.isBooked
                                          ? "bg-red-100 text-red-800"
                                          : slot.isAvailable
                                          ? "bg-green-100 text-green-800 cursor-pointer hover:bg-green-200"
                                          : "bg-gray-100 text-gray-500"
                                      }`}
                                      onClick={() => {
                                        if (
                                          slot.isAvailable &&
                                          !slot.isBooked
                                        ) {
                                          setSelectedStaff(staff.staffId);
                                          setValue("staffId", staff.staffId);
                                          setValue(
                                            "appointmentDate",
                                            `${selectedDate}T${slot.hour}:00`
                                          );
                                        }
                                      }}
                                      title={
                                        slot.isBooked
                                          ? `Booked: ${slot.appointment?.type}`
                                          : slot.isAvailable
                                          ? `Available at ${displayHour}${ampm}`
                                          : `Not available at ${displayHour}${ampm}`
                                      }
                                    >
                                      {displayHour}
                                      {ampm.charAt(0)}
                                    </div>
                                  );
                                })}
                              </div>
                              {staff.availabilityNotes && (
                                <p className="text-xs text-muted-foreground italic">
                                  Note: {staff.availabilityNotes}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              No availability set for this date
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="text-xs text-muted-foreground border-t pt-3 space-y-1">
                      <p>
                        <strong>Legend:</strong>
                      </p>
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-1">
                          <div className="w-3 h-3 bg-green-100 rounded"></div>
                          <span>Available</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <div className="w-3 h-3 bg-red-100 rounded"></div>
                          <span>Booked</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <div className="w-3 h-3 bg-gray-100 rounded"></div>
                          <span>Not Available</span>
                        </div>
                      </div>
                      <p className="italic">
                        Click on available time slots to select them
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <User className="mx-auto h-8 w-8 text-muted-foreground" />
                    <p className="mt-2 text-sm text-muted-foreground">
                      No staff found for this clinic
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Please check if staff members exist and have been assigned
                      to this clinic
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  Select a date to view staff availability
                </p>
                <div className="mt-4 text-xs text-muted-foreground">
                  <p className="font-medium">This overview shows:</p>
                  <ul className="list-disc list-inside mt-2 space-y-1 text-left inline-block">
                    <li>All staff members in your clinic</li>
                    <li>Their availability for the selected date</li>
                    <li>Existing appointments and conflicts</li>
                    <li>Quick booking by clicking time slots</li>
                  </ul>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
