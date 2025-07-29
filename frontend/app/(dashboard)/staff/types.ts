export interface AppointmentEvent extends Event {
  id: string;
  appointmentId: string;
  patientName?: string;
  staffName: string;
  type: string;
  status: string;
  duration: number;
  notes?: string;
  staffId: string;
  firstName?: string;
  lastName?: string;
}

export interface AvailabilityEvent extends Event {
  id: string;
  type: "availability";
  staffId: string;
  staffName: string;
  isAvailable: boolean;
  availabilityId: string;
}

export interface CalendarEvent extends Event {
  id: string;
  resource?: {
    type: "summary" | "appointment" | "availability";
    appointments?: AppointmentEvent[];
    dateKey?: string;
    appointment?: AppointmentEvent;
    title?: string;
  };
}
