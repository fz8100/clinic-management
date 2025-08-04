import { z } from "zod";
import { View } from "react-big-calendar";
import React from "react";

// ============ BASE DOMAIN TYPES ============
export interface Appointment {
  appointmentId: string;
  patientId: string;
  staffId: string;
  clinicId: string;
  appointmentDate: string;
  duration: number;
  type: "consultation" | "checkup" | "procedure" | "follow-up";
  status:
    | "scheduled"
    | "confirmed"
    | "in-progress"
    | "completed"
    | "cancelled"
    | "no-show";
  notes: string;
  diagnosis?: string;
  medications?: string;
  followUpRequired?: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  patientName?: string;
}

export interface StaffMember {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status?: 'active' | 'inactive' | 'pending' | 'suspended';
}

// ============ CALENDAR EVENT TYPES ============
export interface AppointmentEvent {
  id: string;
  appointmentId: string;
  title: string;
  start: Date;
  end: Date;
  patientName: string;
  staffName: string;
  type: string;
  status: string;
  duration: number;
  notes?: string;
}

export interface AvailabilityEvent {
  id: string;
  type: "availability";
  title: string;
  start: Date;
  end: Date;
  staffId: string;
  staffName: string;
  isAvailable: boolean;
}

export type CalendarEvent = AppointmentEvent | AvailabilityEvent;

// ============ SHARED UTILITY TYPES ============
export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface TimeSlot {
  start: Date;
  end: Date;
  staffName?: string;
}

export interface SlotInfo {
  start: Date;
  end: Date;
}

// ============ HOOK PROPS TYPES ============
export interface UseAppointmentEventsProps {
  clinicId: string | null;
  dateRange: DateRange;
  selectedStaff: string;
  currentView: View;
}

export interface UseAvailabilityEventsProps {
  clinicId: string | null;
  dateRange: DateRange;
  selectedStaff: string;
  currentView: View;
  appointmentEvents: AppointmentEvent[];
  staffMembers: StaffMember[];
}

export interface UseCalendarDataProps {
  clinicId: string | null;
  dateRange: DateRange;
  selectedStaff: string;
  currentView: View;
}

// ============ COMPONENT PROPS TYPES ============
export interface CalendarWrapperProps {
  currentView: View;
  currentDate: Date;
  allEvents: CalendarEvent[];
  staffMembers: StaffMember[];
  hasNoData: boolean;
  onSelectEvent: (event: CalendarEvent, e: React.SyntheticEvent<HTMLElement, globalThis.Event>) => void;
  onSelectSlot: (slotInfo: SlotInfo) => void;
  onShowMore: (events: CalendarEvent[], date: Date) => void;
  onViewChange: (view: View) => void;
  onNavigate: (date: Date) => void;
}

export interface CalendarToolbarProps {
  currentView: View;
  currentDate: Date;
  appointmentEvents: AppointmentEvent[];
  selectedStaff: string;
  staffMembers: StaffMember[];
  onViewChange: (view: View) => void;
  onDateChange: (date: Date) => void;
  onStaffChange: (staffId: string) => void;
}

// ============ FORM & VALIDATION TYPES ============
export const appointmentSchema = z.object({
  patientId: z.string().uuid("Please select a patient"),
  staffId: z.string().uuid("Please select a staff member"),
  appointmentDate: z.string().min(1, "Please select a date"),
  appointmentTime: z.string().optional(),
  duration: z
    .number()
    .min(10, "Minimum duration is 10 minutes")
    .max(480, "Maximum duration is 8 hours"),
  type: z.enum(["consultation", "checkup", "procedure", "follow-up"], {
    required_error: "Please select appointment type",
  }),
  notes: z.string().optional(),
  waitlist: z.boolean().optional(),
});

export type AppointmentFormData = z.infer<typeof appointmentSchema>;
