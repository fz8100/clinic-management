// Staff Availability Types

export interface CalendarEvent {
  id: string;
  start: Date;
  end: Date;
  title?: string;
  [key: string]: any;
}

export interface AvailabilityEvent extends CalendarEvent {
  type: 'availability';
  staffId: string;
  start: Date;
  end: Date;
  title?: string;
  isAvailable?: boolean;
  availabilityId?: string;
  staffName?: string;
}

export interface AppointmentEvent extends CalendarEvent {
  appointmentId: string;
  type: 'follow-up' | 'consultation' | 'checkup' | 'procedure';
  status: 'scheduled' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled' | 'no-show';
  duration: number;
  notes: string;
  staffId: string;
  staffName?: string;
  start: Date;
  end: Date;
}

export interface TimeSlotFormatterProps {
  start: Date;
  end: Date;
  culture?: string;
  localizer?: any;
}