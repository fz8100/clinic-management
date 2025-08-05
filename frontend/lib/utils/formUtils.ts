import { z } from 'zod';

/**
 * Common validation schemas
 */
export const commonSchemas = {
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().regex(/^[\+]?[1-9][\d]{0,15}$/, 'Please enter a valid phone number'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
      'Password must contain uppercase, lowercase, number, and special character'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  required: z.string().min(1, 'This field is required'),
  date: z.string().refine((date) => !isNaN(Date.parse(date)), 'Please enter a valid date'),
  positiveNumber: z.number().positive('Must be a positive number'),
  currency: z.number().min(0, 'Amount must be positive').multipleOf(0.01, 'Invalid amount format')
};

/**
 * Patient form validation schema
 */
export const patientFormSchema = z.object({
  firstName: commonSchemas.name,
  lastName: commonSchemas.name,
  email: commonSchemas.email.optional(),
  phoneNumber: commonSchemas.phone.optional(),
  dateOfBirth: commonSchemas.date.optional(),
  gender: z.enum(['male', 'female', 'other', '']).optional(),
  bloodType: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', '']).optional(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  emergencyPhone: commonSchemas.phone.optional(),
  allergies: z.string().optional(),
  medications: z.string().optional(),
  medicalHistory: z.string().optional()
});

/**
 * Staff form validation schema
 */
export const staffFormSchema = z.object({
  firstName: commonSchemas.name,
  lastName: commonSchemas.name,
  email: commonSchemas.email,
  phoneNumber: commonSchemas.phone.optional(),
  role: z.enum(['staff', 'clinic_admin']),
  specialization: z.string().optional(),
  licenseNumber: z.string().optional(),
  department: z.string().optional(),
  hireDate: commonSchemas.date.optional()
});

/**
 * Appointment form validation schema
 */
export const appointmentFormSchema = z.object({
  patientId: commonSchemas.required,
  staffId: commonSchemas.required,
  appointmentDate: commonSchemas.date,
  duration: z.number().min(15, 'Minimum duration is 15 minutes').max(480, 'Maximum duration is 8 hours'),
  type: z.enum(['consultation', 'follow-up', 'procedure', 'checkup', 'emergency']),
  notes: z.string().optional(),
  status: z.enum(['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show']).optional()
});

/**
 * Form field configuration types
 */
export interface FormFieldConfig {
  name: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'password' | 'textarea' | 'select' | 'date' | 'datetime-local' | 'number';
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  validation?: z.ZodSchema;
  description?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Common form field configurations
 */
export const commonFormFields = {
  firstName: {
    name: 'firstName',
    label: 'First Name',
    type: 'text' as const,
    placeholder: 'Enter first name',
    required: true,
    validation: commonSchemas.name
  },
  lastName: {
    name: 'lastName',
    label: 'Last Name',
    type: 'text' as const,
    placeholder: 'Enter last name',
    required: true,
    validation: commonSchemas.name
  },
  email: {
    name: 'email',
    label: 'Email Address',
    type: 'email' as const,
    placeholder: 'Enter email address',
    validation: commonSchemas.email
  },
  phone: {
    name: 'phoneNumber',
    label: 'Phone Number',
    type: 'tel' as const,
    placeholder: '+1 (555) 123-4567',
    validation: commonSchemas.phone
  },
  dateOfBirth: {
    name: 'dateOfBirth',
    label: 'Date of Birth',
    type: 'date' as const,
    validation: commonSchemas.date
  },
  gender: {
    name: 'gender',
    label: 'Gender',
    type: 'select' as const,
    options: [
      { value: '', label: 'Select gender' },
      { value: 'male', label: 'Male' },
      { value: 'female', label: 'Female' },
      { value: 'other', label: 'Other' }
    ]
  },
  bloodType: {
    name: 'bloodType',
    label: 'Blood Type',
    type: 'select' as const,
    options: [
      { value: '', label: 'Select blood type' },
      { value: 'A+', label: 'A+' },
      { value: 'A-', label: 'A-' },
      { value: 'B+', label: 'B+' },
      { value: 'B-', label: 'B-' },
      { value: 'AB+', label: 'AB+' },
      { value: 'AB-', label: 'AB-' },
      { value: 'O+', label: 'O+' },
      { value: 'O-', label: 'O-' }
    ]
  }
};

/**
 * Form utility functions
 */
export const formUtils = {
  /**
   * Get form errors in a standardized format
   */
  getFormErrors: (error: z.ZodError) => {
    const errors: Record<string, string> = {};
    error.errors.forEach((err) => {
      if (err.path.length > 0) {
        errors[err.path[0] as string] = err.message;
      }
    });
    return errors;
  },

  /**
   * Sanitize form data
   */
  sanitizeFormData: (data: Record<string, any>) => {
    const sanitized: Record<string, any> = {};
    
    Object.entries(data).forEach(([key, value]) => {
      if (typeof value === 'string') {
        // Trim whitespace
        const trimmed = value.trim();
        // Convert empty strings to undefined for optional fields
        sanitized[key] = trimmed === '' ? undefined : trimmed;
      } else {
        sanitized[key] = value;
      }
    });
    
    return sanitized;
  },

  /**
   * Format form data for API submission
   */
  formatForAPI: (data: Record<string, any>) => {
    const formatted = formUtils.sanitizeFormData(data);
    
    // Remove undefined values
    Object.keys(formatted).forEach(key => {
      if (formatted[key] === undefined) {
        delete formatted[key];
      }
    });
    
    return formatted;
  },

  /**
   * Get default values for form fields
   */
  getDefaultValues: (fields: FormFieldConfig[]) => {
    const defaults: Record<string, any> = {};
    
    fields.forEach(field => {
      switch (field.type) {
        case 'text':
        case 'email':
        case 'tel':
        case 'textarea':
          defaults[field.name] = '';
          break;
        case 'select':
          defaults[field.name] = field.options?.[0]?.value || '';
          break;
        case 'date':
        case 'datetime-local':
          defaults[field.name] = '';
          break;
        case 'number':
          defaults[field.name] = 0;
          break;
        default:
          defaults[field.name] = '';
      }
    });
    
    return defaults;
  },

  /**
   * Validate individual field
   */
  validateField: (value: any, schema: z.ZodSchema) => {
    try {
      schema.parse(value);
      return { isValid: true, error: null };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return { isValid: false, error: error.errors[0]?.message || 'Invalid value' };
      }
      return { isValid: false, error: 'Validation failed' };
    }
  }
};

/**
 * Form step configuration for multi-step forms
 */
export interface FormStep {
  id: string;
  title: string;
  description?: string;
  fields: FormFieldConfig[];
  validation?: z.ZodSchema;
}

/**
 * Multi-step form configurations
 */
export const multiStepForms = {
  patientRegistration: [
    {
      id: 'personal',
      title: 'Personal Information',
      description: 'Basic patient details',
      fields: [
        commonFormFields.firstName,
        commonFormFields.lastName,
        commonFormFields.dateOfBirth,
        commonFormFields.gender
      ]
    },
    {
      id: 'contact',
      title: 'Contact Information',
      description: 'How to reach the patient',
      fields: [
        commonFormFields.email,
        commonFormFields.phone,
        {
          name: 'address',
          label: 'Address',
          type: 'textarea' as const,
          placeholder: 'Enter complete address'
        }
      ]
    },
    {
      id: 'medical',
      title: 'Medical Information',
      description: 'Important medical details',
      fields: [
        commonFormFields.bloodType,
        {
          name: 'allergies',
          label: 'Allergies',
          type: 'textarea' as const,
          placeholder: 'List any known allergies'
        },
        {
          name: 'medications',
          label: 'Current Medications',
          type: 'textarea' as const,
          placeholder: 'List current medications'
        }
      ]
    }
  ] as FormStep[],

  appointmentBooking: [
    {
      id: 'patient',
      title: 'Select Patient',
      description: 'Choose the patient for this appointment',
      fields: [
        {
          name: 'patientId',
          label: 'Patient',
          type: 'select' as const,
          required: true,
          options: [] // Will be populated dynamically
        }
      ]
    },
    {
      id: 'schedule',
      title: 'Schedule Appointment',
      description: 'Choose date, time, and staff',
      fields: [
        {
          name: 'appointmentDate',
          label: 'Date & Time',
          type: 'datetime-local' as const,
          required: true
        },
        {
          name: 'staffId',
          label: 'Staff Member',
          type: 'select' as const,
          required: true,
          options: [] // Will be populated dynamically
        },
        {
          name: 'duration',
          label: 'Duration (minutes)',
          type: 'number' as const,
          placeholder: '30'
        }
      ]
    },
    {
      id: 'details',
      title: 'Appointment Details',
      description: 'Additional information',
      fields: [
        {
          name: 'type',
          label: 'Appointment Type',
          type: 'select' as const,
          required: true,
          options: [
            { value: 'consultation', label: 'Consultation' },
            { value: 'follow-up', label: 'Follow-up' },
            { value: 'procedure', label: 'Procedure' },
            { value: 'checkup', label: 'Checkup' },
            { value: 'emergency', label: 'Emergency' }
          ]
        },
        {
          name: 'notes',
          label: 'Notes',
          type: 'textarea' as const,
          placeholder: 'Any additional notes or requirements'
        }
      ]
    }
  ] as FormStep[]
};