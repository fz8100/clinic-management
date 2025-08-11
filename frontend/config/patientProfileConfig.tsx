import { 
  User, 
  Heart, 
  FileText, 
  Activity, 
  Calendar, 
  Folder, 
  CreditCard, 
  Bell 
} from "lucide-react";
import { NavigationItem, SubTabItem } from "@/types/patient.types";

// Sub-tabs for Notes section
export const notesSubTabs: SubTabItem[] = [
  {
    id: "treatment-notes",
    label: "Treatment Notes",
    icon: <FileText className="h-4 w-4" />,
  },
  {
    id: "soap-notes",
    label: "SOAP Notes",
    icon: <Activity className="h-4 w-4" />,
  },
];

// Sub-tabs for Appointments/Recalls section
export const appointmentRecallSubTabs: SubTabItem[] = [
  {
    id: "appointments",
    label: "Appointments",
    icon: <Calendar className="h-4 w-4" />,
  },
  {
    id: "recalls",
    label: "Recalls",
    icon: <Bell className="h-4 w-4" />,
  },
];

// Sub-tabs for Invoices/Payments section
export const invoicesPaymentsSubTabs: SubTabItem[] = [
  {
    id: "invoices",
    label: "Invoices",
    icon: <FileText className="h-4 w-4" />,
  },
  {
    id: "payments",
    label: "Payments",
    icon: <CreditCard className="h-4 w-4" />,
  },
];

// Navigation items for clinic admin and super admin
export const clinicAdminNavigationItems: NavigationItem[] = [
  {
    id: "details",
    label: "Patient Details",
    icon: <User className="h-4 w-4" />,
  },
  {
    id: "medical-history",
    label: "Medical History",
    icon: <Heart className="h-4 w-4" />,
  },
  {
    id: "notes",
    label: "Notes",
    icon: <FileText className="h-4 w-4" />,
    hasSubTabs: true,
    subTabs: notesSubTabs,
  },
  { 
    id: "files", 
    label: "Files", 
    icon: <Folder className="h-4 w-4" /> 
  },
  {
    id: "appointment-recalls",
    label: "Appointment/Recalls",
    icon: <Calendar className="h-4 w-4" />,
    hasSubTabs: true,
    subTabs: appointmentRecallSubTabs,
  },
  { 
    id: "cases", 
    label: "Cases", 
    icon: <Activity className="h-4 w-4" /> 
  },
  {
    id: "invoices-payments",
    label: "Invoices/Payments",
    icon: <CreditCard className="h-4 w-4" />,
    hasSubTabs: true,
    subTabs: invoicesPaymentsSubTabs,
  },
];

// Navigation items for staff (more limited)
export const staffNavigationItems: NavigationItem[] = [
  { 
    id: "overview", 
    label: "Patient Overview", 
    icon: <User className="h-4 w-4" /> 
  },
  {
    id: "notes",
    label: "Notes",
    icon: <FileText className="h-4 w-4" />,
    hasSubTabs: true,
    subTabs: notesSubTabs,
  },
  {
    id: "appointment-recalls",
    label: "Appointment/Recalls",
    icon: <Calendar className="h-4 w-4" />,
    hasSubTabs: true,
    subTabs: appointmentRecallSubTabs,
  },
];

// Section descriptions for clinic admin
export const clinicAdminSectionDescriptions = {
  'details': 'Complete patient demographics and contact information',
  'medical-history': 'Medical history, conditions, and health background',
  'notes': 'Clinical documentation including treatment notes and SOAP notes',
  'files': 'Patient documents, images, and medical files',
  'appointment-recalls': 'Appointment scheduling and patient recall management',
  'cases': 'Medical cases and treatment tracking',
  'invoices-payments': 'Billing, invoice management, and payment tracking',
  // Keep individual descriptions for sub-tab content
  'treatment-notes': 'Clinical notes and treatment documentation visible to patients',
  'soap-notes': 'Professional medical documentation - confidential and secure',
  'appointments': 'Appointment history and scheduling management',
  'recalls': 'Patient reminders and follow-up notifications',
  'invoices': 'Billing and invoice management',
  'payments': 'Payment history and financial records'
};

// Section descriptions for staff
export const staffSectionDescriptions = {
  'overview': 'Complete patient overview and appointment summary',
  'notes': 'Clinical documentation including treatment notes and SOAP notes',
  'appointment-recalls': 'Appointment scheduling and patient recall management',
  // Keep individual descriptions for sub-tab content
  'treatment-notes': 'Clinical notes and treatment documentation visible to patients',
  'soap-notes': 'Professional medical documentation - confidential and secure',
  'appointments': 'Appointment history and scheduling management',
  'recalls': 'Patient reminders and follow-up notifications',
  'invoices': 'Billing and invoice management',
  'payments': 'Payment history and financial records'
};

// Get navigation items based on user role
export const getNavigationItems = (userRole: string): NavigationItem[] => {
  switch (userRole) {
    case 'clinic_admin':
    case 'super_admin':
      return clinicAdminNavigationItems;
    case 'staff':
      return staffNavigationItems;
    default:
      return [];
  }
};

// Get section descriptions based on user role
export const getSectionDescriptions = (userRole: string): Record<string, string> => {
  switch (userRole) {
    case 'clinic_admin':
    case 'super_admin':
      return clinicAdminSectionDescriptions;
    case 'staff':
      return staffSectionDescriptions;
    default:
      return {};
  }
};

// Get back path based on user role
export const getBackPath = (userRole: string): string => {
  switch (userRole) {
    case 'clinic_admin':
    case 'super_admin':
      return '/clinic-admin/patients';
    case 'staff':
      return '/staff/patients';
    default:
      return '/';
  }
};

// Get edit path based on user role
export const getEditPath = (userRole: string, patientId: string): string | undefined => {
  switch (userRole) {
    case 'clinic_admin':
    case 'super_admin':
      return `/clinic-admin/patients/edit/${patientId}`;
    case 'staff':
      return undefined; // Staff typically can't edit patient details
    default:
      return undefined;
  }
};