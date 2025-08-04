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
  useGetSelectedStaffOverviewQuery,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  ChevronLeft,
  Calendar,
  Clock,
  User,
  UserCheck,
  Plus,
  Loader2,
  CalendarDays,
  Users,
  Activity
} from "lucide-react";
import { ModernPageHeader, ModernSectionCard, ModernFormSection } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme } from '@/lib/designSystem';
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
  const [selectedTime, setSelectedTime] = useState(initialTime);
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
      skip: !clinicId || !selectedDate || !!selectedStaff,
    }
  );

  // Fetch selected staff overview when staff is selected
  const {
    data: selectedStaffOverviewData,
    refetch: refetchSelectedStaffOverview,
    isLoading: isLoadingSelectedStaff,
    isError: isSelectedStaffError,
    error: selectedStaffError,
  } = useGetSelectedStaffOverviewQuery(
    {
      staffId: selectedStaff,
      date: selectedDate,
    },
    {
      skip: !selectedStaff || !selectedDate,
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
      appointmentDate: initialDate,
      appointmentTime: selectedTime,
      duration: parseInt(initialDuration),
      type: "consultation",
      notes: "",
      waitlist: false,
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

  // Utility functions for time conversion
  const convertTo24Hour = (time12h: string) => {
    const [time, period] = time12h.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    
    if (period === 'AM' && hours === 12) hours = 0;
    if (period === 'PM' && hours !== 12) hours += 12;
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  const convertTo12Hour = (time24h: string) => {
    const [hours, minutes] = time24h.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
  };

  // Generate time slots for selection (10-minute intervals from 8 AM to 8 PM)
  const timeSlotOptions = useMemo(() => {
    const slots = [];
    for (let hour = 8; hour < 20; hour++) {
      for (let minute = 0; minute < 60; minute += 10) {
        const time24h = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push({
          value: time24h,
          label: convertTo12Hour(time24h),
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
    setValue("appointmentDate", newDate);
    // Refresh overview when date changes
    setTimeout(() => {
      if (selectedStaff) {
        refetchSelectedStaffOverview();
      } else {
        refetchDailyOverview();
      }
    }, 100);
  };

  const handleTimeChange = (newTime: string) => {
    setSelectedTime(newTime);
    setValue("appointmentTime", newTime);
  };

  const handleTimeSlotSelect = (slot: {
    startTime: string;
    endTime: string;
    duration: number;
  }) => {
    handleTimeChange(slot.startTime);
    setValue("duration", slot.duration);
  };

  // Render staff card component
  const renderStaffCard = (staff: any) => (
    <div
      key={staff.staffId}
      className={`rounded-xl p-4 transition-all duration-200 cursor-pointer ${
        selectedStaff === staff.staffId
          ? "border-2 border-blue-500 bg-blue-50 shadow-md"
          : "border border-gray-200 hover:border-blue-300 hover:shadow-md bg-white"
      }`}
      onClick={() => {
        setSelectedStaff(staff.staffId);
        setValue("staffId", staff.staffId);
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
            {staff.staffName.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 text-sm">
              {staff.staffName}
            </h4>
            {staff.specialization && (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-medium">
                {staff.specialization}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-3">
          {staff.totalAppointments > 0 && (
            <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded-full font-medium">
              {staff.totalAppointments} appointments
            </span>
          )}
          <div
            className={`w-4 h-4 rounded-full flex items-center justify-center ${
              staff.hasAvailabilitySet
                ? "bg-green-500"
                : "bg-gray-300"
            }`}
          >
            {staff.hasAvailabilitySet && (
              <div className="w-2 h-2 bg-white rounded-full"></div>
            )}
          </div>
        </div>
      </div>

      {staff.hasAvailabilitySet ? (
        <div className="space-y-3">
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 text-xs">
            {staff.hourlySchedule.map((slot: any, idx: number) => {
              const hour = parseInt(slot.hour.split(":")[0]);
              const displayHour =
                hour > 12
                  ? hour - 12
                  : hour === 0
                  ? 12
                  : hour;
              const ampm = hour >= 12 ? "PM" : "AM";

              // Determine slot color based on new logic
              let slotClass = "";
              let titleText = "";
              
              if (slot.isBooked) {
                slotClass = "bg-red-100 text-red-800 border border-red-200";
                titleText = `Fully booked: ${slot.appointments?.[0]?.type || 'No slots available'}`;
              } else if (slot.isPartiallyBooked) {
                slotClass = "bg-orange-100 text-orange-800 border border-orange-200";
                titleText = `Partially booked: ${slot.totalBookedMinutes || 0} min used, ${slot.availableMinutes || 0} min available`;
              } else if (slot.isAvailable) {
                slotClass = "bg-green-100 text-green-800 border border-green-200 cursor-pointer hover:bg-green-200 hover:shadow-sm";
                titleText = `Available at ${displayHour}${ampm}`;
              } else {
                slotClass = "bg-gray-100 text-gray-500 border border-gray-200";
                titleText = `Not available at ${displayHour}${ampm}`;
              }

              return (
                <div
                  key={idx}
                  className={`p-2 text-center rounded-lg text-xs font-semibold transition-all duration-200 ${slotClass}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (slot.isAvailable && !slot.isBooked) {
                      setSelectedStaff(staff.staffId);
                      setValue("staffId", staff.staffId);
                      handleTimeChange(slot.hour);
                    }
                  }}
                  title={titleText}
                >
                  <div className="flex flex-col items-center">
                    <span>{displayHour}</span>
                    <span className="text-[10px] opacity-75">{ampm}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {staff.availabilityNotes && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-xs text-amber-800 font-medium">
                📝 Note: {staff.availabilityNotes}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-4">
          <div className="w-12 h-12 mx-auto mb-2 bg-gray-100 rounded-full flex items-center justify-center">
            <Calendar className="h-6 w-6 text-gray-400" />
          </div>
          <p className="text-xs text-gray-600 font-medium">
            No availability set for this date
          </p>
        </div>
      )}
    </div>
  );

  // Render legend and instructions
  const renderLegendAndInstructions = () => (
    <div className="bg-gray-50 rounded-lg p-4">
      <h4 className="text-sm font-semibold text-gray-900 mb-3">Legend & Instructions</h4>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-green-100 border border-green-200 rounded"></div>
          <span className="text-xs font-medium text-gray-700">Available</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-orange-100 border border-orange-200 rounded"></div>
          <span className="text-xs font-medium text-gray-700">Partially Booked</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-red-100 border border-red-200 rounded"></div>
          <span className="text-xs font-medium text-gray-700">Fully Booked</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-gray-100 border border-gray-200 rounded"></div>
          <span className="text-xs font-medium text-gray-700">Not Available</span>
        </div>
      </div>
      <p className="text-xs text-gray-600 italic">
        💡 Click on staff cards to select them, then click available time slots to schedule appointments
      </p>
    </div>
  );

  const onSubmit = async (data: AppointmentFormData) => {
    try {
      const patient = patientsData?.patients?.find(
        (patient) => patient.patientId === data?.patientId
      );
      
      // Combine date and time
      const appointmentDateTime = `${data.appointmentDate}T${data.appointmentTime || selectedTime}:00`;
      
      const updatedData = {
        ...data,
        appointmentDate: appointmentDateTime,
        firstName: patient?.firstName,
        lastName: patient?.lastName,
        waitlist: data.waitlist || false,
      };
      
      // Remove the separate time field for backend
      delete updatedData.appointmentTime;
      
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
    <div className="flex-1 space-y-6 p-4 md:p-6">
      {/* Modern Breadcrumb */}
      <div className="flex items-center space-x-2 text-sm">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="p-0 h-auto font-normal text-muted-foreground hover:text-foreground transition-colors duration-200"
        >
          <ChevronLeft className="mr-1 h-4 w-4" />
          Back to Appointments
        </Button>
        <span className="text-muted-foreground">/</span>
        <span className="text-foreground font-medium">New Appointment</span>
      </div>

      {/* Modern Header */}
      <ModernPageHeader
        title="Create New Appointment"
        description="Schedule a new appointment for a patient with available staff members in your clinic"
        icon={Plus}
        variant="primary"
        breadcrumb={[
          { label: "Appointments", href: "/clinic-admin/appointments" },
          { label: "New Appointment" }
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Modern Appointment Form */}
        <ModernSectionCard 
          title="Appointment Details"
          description="Fill in the appointment information below"
          icon={Calendar}
          className="h-fit"
        >
          <div className="p-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Patient Selection */}
              <ModernFormSection title="Patient Information" icon={User}>
                <div className="space-y-2">
                  <Label htmlFor="patientId" className="text-sm font-medium text-gray-700">
                    Select Patient
                  </Label>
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
                    <p className="text-sm text-red-500 flex items-center gap-1">
                      <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                      {errors.patientId.message}
                    </p>
                  )}
                </div>
              </ModernFormSection>

              {/* Staff Selection */}
              <ModernFormSection title="Staff Assignment" icon={UserCheck}>
                <div className="space-y-2">
                  <Label htmlFor="staffId" className="text-sm font-medium text-gray-700">
                    Assign Staff Member
                  </Label>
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
                    <p className="text-sm text-red-500 flex items-center gap-1">
                      <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                      {errors.staffId.message}
                    </p>
                  )}
                </div>
              </ModernFormSection>

              {/* Date & Time Selection */}
              <ModernFormSection title="Appointment Schedule" icon={CalendarDays}>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="date" className="text-sm font-medium text-gray-700">
                      Date
                    </Label>
                    <Input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => handleDateChange(e.target.value)}
                      min={moment().format("YYYY-MM-DD")}
                      className="h-11"
                    />
                    {errors.appointmentDate && (
                      <p className="text-sm text-red-500 flex items-center gap-1">
                        <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                        {errors.appointmentDate.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="appointmentTime" className="text-sm font-medium text-gray-700">
                      Time (12-hour format)
                    </Label>
                    <Select
                      value={selectedTime}
                      onValueChange={handleTimeChange}
                    >
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Select time" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {timeSlotOptions.map((slot) => (
                          <SelectItem key={slot.value} value={slot.value}>
                            {slot.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.appointmentTime && (
                      <p className="text-sm text-red-500 flex items-center gap-1">
                        <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                        {errors.appointmentTime.message}
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration" className="text-sm font-medium text-gray-700">
                    Duration
                  </Label>
                  <Select
                    value={watch("duration").toString()}
                    onValueChange={(value) =>
                      setValue("duration", parseInt(value))
                    }
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="20">20 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="45">45 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="90">1.5 hours</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.duration && (
                    <p className="text-sm text-red-500 flex items-center gap-1">
                      <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                      {errors.duration.message}
                    </p>
                  )}
                </div>
              </ModernFormSection>

              {/* Appointment Details */}
              <ModernFormSection title="Appointment Details" icon={Activity}>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="type" className="text-sm font-medium text-gray-700">
                      Appointment Type
                    </Label>
                    <Select
                      value={watch("type")}
                      onValueChange={(value: any) => setValue("type", value)}
                    >
                      <SelectTrigger className="h-11">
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
                      <p className="text-sm text-red-500 flex items-center gap-1">
                        <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                        {errors.type.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes" className="text-sm font-medium text-gray-700">
                      Notes (Optional)
                    </Label>
                    <textarea
                      {...register("notes")}
                      className="w-full min-h-[100px] px-4 py-3 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none"
                      placeholder="Add any additional notes or special instructions..."
                    />
                  </div>
                  
                  {/* Waitlist Option */}
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="waitlist"
                        checked={watch("waitlist") || false}
                        onCheckedChange={(checked) => setValue("waitlist", !!checked)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <Label 
                          htmlFor="waitlist" 
                          className="text-sm font-medium text-amber-800 cursor-pointer"
                        >
                          Add to waitlist if slot is unavailable
                        </Label>
                        <p className="text-xs text-amber-700 mt-1">
                          If the selected time slot is already booked, this appointment will be added to the waitlist and can be scheduled when the slot becomes available.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </ModernFormSection>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200">
                <Button 
                  type="submit" 
                  disabled={isCreating}
                  className="h-11 px-8 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating Appointment...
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
                  className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-gray-700 font-semibold rounded-lg transition-all duration-200"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </ModernSectionCard>

        {/* Modern Daily Staff Availability Overview */}
        <ModernSectionCard 
          title={selectedStaff ? "Selected Staff Availability" : "Daily Staff Overview"}
          description={selectedDate ? 
            (selectedStaff 
              ? `Availability for selected staff on ${moment(selectedDate).format("dddd, MMMM Do, YYYY")}`
              : `Staff availability for ${moment(selectedDate).format("dddd, MMMM Do, YYYY")}${
                  dailyOverviewData ? ` • ${dailyOverviewData.totalWithAvailability} of ${dailyOverviewData.totalStaff} staff have availability set` : ''
                }`
            ) : 
            "Select a date to view staff availability"
          }
          icon={Users}
          className="h-fit"
        >
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-600" />
                Available Staff
              </h3>
              {selectedDate && !isLoadingOverview && !isLoadingSelectedStaff && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (selectedStaff) {
                      refetchSelectedStaffOverview();
                    } else {
                      refetchDailyOverview();
                    }
                  }}
                  className="h-8 px-3 border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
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
            </div>
            {selectedDate ? (
              <div className="space-y-4">
                {(isLoadingOverview || isLoadingSelectedStaff) ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="flex flex-col items-center space-y-3">
                      <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                      <span className="text-sm text-gray-600 font-medium">
                        Loading staff availability...
                      </span>
                    </div>
                  </div>
                ) : (isOverviewError || isSelectedStaffError) ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 bg-red-50 rounded-full flex items-center justify-center">
                      <Calendar className="h-8 w-8 text-red-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Failed to load staff overview
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">
                      {((overviewError && "data" in overviewError) || (selectedStaffError && "data" in selectedStaffError))
                        ? ((overviewError as any)?.data?.error || (selectedStaffError as any)?.data?.error || "Unknown error occurred")
                        : "Please try again or contact support"}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (selectedStaff) {
                          refetchSelectedStaffOverview();
                        } else {
                          refetchDailyOverview();
                        }
                      }}
                      className="px-4 py-2 border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
                    >
                      Try Again
                    </Button>
                  </div>
                ) : (selectedStaff && selectedStaffOverviewData) ? (
                  <>
                    {/* Selected Staff Display */}
                    <div className="space-y-4">
                      {renderStaffCard(selectedStaffOverviewData.staffOverview)}
                    </div>
                    <div className="border-t border-gray-200 pt-4 mt-6">
                      {renderLegendAndInstructions()}
                    </div>
                  </>
                ) : (!selectedStaff && dailyOverviewData?.staffOverview?.length) ? (
                  <>
                    <div className="max-h-80 overflow-y-auto space-y-4 custom-scrollbar">
                      {dailyOverviewData.staffOverview.map((staff) => renderStaffCard(staff))}
                    </div>
                    <div className="border-t border-gray-200 pt-4 mt-6">
                      {renderLegendAndInstructions()}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                      <User className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      No staff found for this clinic
                    </h3>
                    <p className="text-sm text-gray-600">
                      Please check if staff members exist and have been assigned to this clinic
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
                  <Calendar className="h-8 w-8 text-blue-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Select a date to view staff availability
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  Choose a date from the form to see real-time staff availability and schedule appointments
                </p>
                <div className="bg-blue-50 rounded-lg p-6 text-left max-w-md mx-auto">
                  <h4 className="text-sm font-semibold text-blue-900 mb-3">📊 This overview shows:</h4>
                  <ul className="space-y-2 text-sm text-blue-800">
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                      All staff members in your clinic
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                      Their availability for the selected date
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                      Existing appointments and conflicts
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                      Quick booking by clicking time slots
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </ModernSectionCard>
      </div>
    </div>
  );
}
