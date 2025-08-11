import { useMemo } from "react";
import moment from "moment";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
import { useAuthStateReady } from "@/hooks/useAuthStateReady";
import { 
  AppointmentEvent, 
  UseAppointmentEventsProps, 
  StaffMember 
} from "../types";

export const useAppointmentEvents = ({
  clinicId,
  dateRange,
  selectedStaff,
  currentView,
}: UseAppointmentEventsProps) => {
  // Fetch appointments data
  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery(
      clinicId
        ? {
            clinicId,
            startDate: dateRange.startDate,
            endDate: dateRange.endDate,
            ...(selectedStaff !== "all" && { staffId: selectedStaff }),
          }
        : undefined,
      {
        skip: !clinicId,
        refetchOnMountOrArgChange: 300, // Only refetch if data is older than 5 minutes
        refetchOnReconnect: false,
      }
    );

  // Fetch staff data - cache for 10 minutes
  const { data: staffData, isLoading: isLoadingStaff } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    { 
      skip: !clinicId,
      refetchOnMountOrArgChange: 600, // Cache staff data for 10 minutes
      refetchOnReconnect: false,
    }
  );

  // Filter staff members only
  const staffMembers: StaffMember[] = useMemo(() => {
    return (staffData?.users?.filter((user) => user.role === "staff") || []) as StaffMember[];
  }, [staffData]);

  // Process appointments into calendar events
  const appointmentEvents: AppointmentEvent[] = useMemo(() => {
    if (!appointmentsData?.appointments) return [];

    return appointmentsData.appointments.map((appointment) => {
      const startDate = new Date(appointment.appointmentDate);
      const endDate = new Date(
        startDate.getTime() + appointment.duration * 60000
      );

      const staff = staffMembers.find((s) => s.userId === appointment.staffId);
      const staffName = staff
        ? `${staff.firstName} ${staff.lastName}`
        : "Unknown Staff";

      // Get staff initials from firstname
      const staffInitials = staff?.firstName
        ? staff.firstName.charAt(0).toUpperCase()
        : "?";

      // Use reliable moment formatting for times
      const startTimeStr = moment(startDate).format("h:mm A");
      const endTimeStr = moment(endDate).format("h:mm A");

      return {
        id: appointment.appointmentId,
        appointmentId: appointment.appointmentId,
        title: `${
          currentView === "month"
            ? startTimeStr + " - " + endTimeStr + " - " + staffInitials + "."
            : staffInitials
        } ${staff?.lastName}`,
        start: startDate,
        end: endDate,
        patientName: appointment.patientId, // In real app, you'd fetch patient data
        staffName,
        type: appointment.type,
        status: appointment.status,
        duration: appointment.duration,
        notes: appointment.notes,
      };
    });
  }, [appointmentsData, staffMembers, currentView]);

  return {
    appointmentEvents,
    staffMembers,
    isLoadingAppointments,
    isLoadingStaff,
    appointmentsData,
  };
};