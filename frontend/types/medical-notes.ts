// Shared types for medical notes (both treatment and SOAP notes)

export type NoteCategory = 
  | 'consultation' 
  | 'diagnosis' 
  | 'treatment' 
  | 'medication' 
  | 'procedure' 
  | 'follow-up';

export type NotePriority = 'low' | 'medium' | 'high';

export type NoteStatus = 'draft' | 'finalized' | 'archived';

export interface BaseNote {
  noteId: string;
  patientId: string;
  clinicId: string;
  appointmentId: string;
  category: NoteCategory;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName: string;
}

export interface TreatmentNote extends BaseNote {
  content: string;
  date: string; // appointment date
}

export interface SOAPNote extends BaseNote {
  templateId: string;
  templateName: string;
  soapData: {
    subjective?: {
      responses: Record<string, { value: string }>;
    };
    objective?: {
      responses: Record<string, { value: string }>;
    };
    assessment?: {
      responses: Record<string, { value: string }>;
    };
    plan?: {
      responses: Record<string, { value: string }>;
    };
  };
  bodyChartData?: any;
  finalized: boolean;
  finalizedAt?: string;
  finalizedBy?: string;
}

export const NOTE_CATEGORIES: Array<{ value: NoteCategory; label: string }> = [
  { value: 'consultation', label: 'Consultation' },
  { value: 'diagnosis', label: 'Diagnosis' },
  { value: 'treatment', label: 'Treatment' },
  { value: 'medication', label: 'Medication' },
  { value: 'procedure', label: 'Procedure' },
  { value: 'follow-up', label: 'Follow-up' },
];

export const NOTE_PRIORITIES: Array<{ value: NotePriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

// Utility functions
export const formatNoteDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const getCategoryLabel = (category: NoteCategory): string => {
  return NOTE_CATEGORIES.find(c => c.value === category)?.label || category;
};

export const getCategoryColorScheme = (category: NoteCategory) => {
  const colorMap: Record<NoteCategory, { bg: string; text: string; border: string }> = {
    consultation: { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200' },
    diagnosis: { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' },
    treatment: { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
    medication: { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-200' },
    procedure: { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200' },
    'follow-up': { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-200' },
  };
  
  return colorMap[category] || colorMap.consultation;
};