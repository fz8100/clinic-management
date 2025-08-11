import { useState, useMemo } from 'react';
import { useAppSelector } from "@/hooks/redux";
import { selectCurrentUser, selectUserRole } from "@/store/slices/authSlice";
import { useGetPatientByIdQuery } from "@/store/api/patientsApi";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetTreatmentNotesQuery } from "@/store/api/treatmentNotesApi";
import { useGetPatientSOAPNotesQuery } from "@/store/api/soapNotesApi";
import { Patient, UserRole } from "@/types/patient.types";

interface UsePatientProfileProps {
  patientId: string;
  initialSection?: string;
}

interface UsePatientProfileReturn {
  // State
  activeSection: string;
  setActiveSection: (section: string) => void;
  
  // User info
  user: any;
  userRole: UserRole | string;
  
  // Data
  patient: Patient | null;
  appointmentsData: any;
  notesData: any;
  soapNotesData: any;
  
  // Loading states
  isLoadingPatient: boolean;
  isLoadingAppointments: boolean;
  isLoadingNotes: boolean;
  isLoadingSOAP: boolean;
  
  // Authorization
  hasAccess: boolean;
  
  // Utilities
  calculateAge: (dateOfBirth?: string) => string | number;
}

export const usePatientProfile = ({ 
  patientId, 
  initialSection = "details" 
}: UsePatientProfileProps): UsePatientProfileReturn => {
  const [activeSection, setActiveSection] = useState(initialSection);
  
  const user = useAppSelector(selectCurrentUser);
  const userRole = useAppSelector(selectUserRole);

  // Data queries
  const { data: patientData, isLoading: isLoadingPatient } = useGetPatientByIdQuery(
    patientId,
    { skip: !patientId }
  );

  const { data: appointmentsData, isLoading: isLoadingAppointments } = useGetAppointmentsQuery(
    userRole === 'staff' 
      ? { staffId: user?.userId, patientId: patientId }
      : { patientId: patientId },
    { skip: !patientId }
  );

  const { data: notesData, isLoading: isLoadingNotes } = useGetTreatmentNotesQuery(
    { patientId: patientId },
    { skip: !patientId }
  );

  const { data: soapNotesData, isLoading: isLoadingSOAP } = useGetPatientSOAPNotesQuery(
    patientId,
    { skip: !patientId }
  );

  // Authorization logic
  const hasAccess = useMemo(() => {
    // Clinic admins and super admins have full access
    if (userRole === "clinic_admin" || userRole === "super_admin") return true;
    
    // Staff need to have appointments with the patient
    if (userRole === "staff") {
      if (!appointmentsData?.appointments) return false;
      return appointmentsData.appointments.length > 0;
    }
    
    return false;
  }, [userRole, appointmentsData]);

  const calculateAge = (dateOfBirth?: string) => {
    if (!dateOfBirth) return "Unknown";
    try {
      const today = new Date();
      const birthDate = new Date(dateOfBirth);
      if (isNaN(birthDate.getTime())) return "Unknown";
      
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    } catch {
      return "Unknown";
    }
  };

  return {
    // State
    activeSection,
    setActiveSection,
    
    // User info
    user,
    userRole,
    
    // Data
    patient: patientData?.patient,
    appointmentsData,
    notesData,
    soapNotesData,
    
    // Loading states
    isLoadingPatient,
    isLoadingAppointments,
    isLoadingNotes,
    isLoadingSOAP,
    
    // Authorization
    hasAccess,
    
    // Utilities
    calculateAge
  };
};