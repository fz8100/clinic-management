"use client";

import { z } from 'zod';
import { toast } from '@/hooks/useToast';

// Enhanced validation utilities for settings
export class ValidationError extends Error {
  constructor(
    message: string,
    public field?: string,
    public code?: string,
    public context?: Record<string, any>
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Validation result type
export interface ValidationResult<T = any> {
  success: boolean;
  data?: T;
  errors?: ValidationError[];
  warnings?: string[];
}

// Enhanced validation schema builders
export const createEnhancedConfigurableItemSchema = () => {
  const itemSchema = z.object({
    id: z.string().min(1, 'ID is required'),
    name: z.string()
      .min(1, 'Name is required')
      .max(100, 'Name must be less than 100 characters')
      .regex(/^[a-zA-Z0-9\s\-_&().]+$/, 'Name contains invalid characters'),
    enabled: z.boolean(),
    taxPercentage: z.number()
      .min(0, 'Tax percentage cannot be negative')
      .max(100, 'Tax percentage cannot exceed 100%')
      .multipleOf(0.01, 'Tax percentage must have at most 2 decimal places'),
    isDefault: z.boolean().optional()
  });

  return z.object({
    enabledItems: z.array(itemSchema)
      .min(1, 'At least one item must be configured')
      .max(100, 'Maximum 100 items allowed'),
    customItems: z.array(itemSchema)
      .max(50, 'Maximum 50 custom items allowed')
  }).refine((data) => {
    // Check for duplicate names across all items
    const allNames = [
      ...data.enabledItems.map(item => item.name.toLowerCase()),
      ...data.customItems.map(item => item.name.toLowerCase())
    ];
    const uniqueNames = new Set(allNames);
    return uniqueNames.size === allNames.length;
  }, {
    message: 'Item names must be unique',
    path: ['customItems']
  }).refine((data) => {
    // At least one item must be enabled
    const enabledCount = [
      ...data.enabledItems.filter(item => item.enabled),
      ...data.customItems.filter(item => item.enabled)
    ].length;
    return enabledCount > 0;
  }, {
    message: 'At least one item must be enabled',
    path: ['enabledItems']
  });
};

// Enhanced operating hours validation
export const createEnhancedOperatingHoursSchema = () => {
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
  
  const dayHoursSchema = z.object({
    enabled: z.boolean(),
    openTime: z.string(),
    closeTime: z.string()
  }).refine((data) => {
    // Skip validation when day is closed
    if (!data.enabled) return true;
    
    // Validate time format only when enabled
    return timeRegex.test(data.openTime);
  }, {
    message: "Invalid opening time format (HH:mm)",
    path: ["openTime"]
  }).refine((data) => {
    if (!data.enabled) return true;
    return timeRegex.test(data.closeTime);
  }, {
    message: "Invalid closing time format (HH:mm)",
    path: ["closeTime"]
  }).refine((data) => {
    if (!data.enabled) return true;
    
    // Parse times and validate logic
    const openMinutes = parseInt(data.openTime.split(':')[0]) * 60 + parseInt(data.openTime.split(':')[1]);
    const closeMinutes = parseInt(data.closeTime.split(':')[0]) * 60 + parseInt(data.closeTime.split(':')[1]);
    
    return openMinutes < closeMinutes;
  }, {
    message: "Opening time must be before closing time",
    path: ["closeTime"]
  });

  return z.object({
    hours: z.object({
      monday: dayHoursSchema,
      tuesday: dayHoursSchema,
      wednesday: dayHoursSchema,
      thursday: dayHoursSchema,
      friday: dayHoursSchema,
      saturday: dayHoursSchema,
      sunday: dayHoursSchema
    }),
    timezone: z.string()
      .min(1, 'Timezone is required')
      .regex(/^[A-Za-z]+\/[A-Za-z_]+$/, 'Invalid timezone format')
  }).refine((data) => {
    // At least one day must be enabled
    const enabledDays = Object.values(data.hours).filter(day => day.enabled);
    return enabledDays.length > 0;
  }, {
    message: 'At least one day must be enabled',
    path: ['hours']
  });
};

// Validation helper functions
export const validateWithEnhancedErrorHandling = async <T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  context?: string
): Promise<ValidationResult<T>> => {
  try {
    const result = await schema.parseAsync(data);
    return {
      success: true,
      data: result
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationErrors = error.errors.map(err => new ValidationError(
        err.message,
        err.path.join('.'),
        err.code,
        { context, originalError: err }
      ));

      return {
        success: false,
        errors: validationErrors
      };
    }

    // Handle unexpected errors
    return {
      success: false,
      errors: [new ValidationError(
        error instanceof Error ? error.message : 'Unknown validation error',
        undefined,
        'UNKNOWN_ERROR',
        { context, originalError: error }
      )]
    };
  }
};

// Form validation hook with enhanced error handling
export const useEnhancedValidation = () => {
  const showValidationErrors = (errors: ValidationError[]) => {
    errors.forEach(error => {
      const message = error.field 
        ? `${error.field}: ${error.message}`
        : error.message;
      
      toast({
        title: 'Validation Error',
        description: message,
        variant: 'destructive',
      });
    });
  };

  const showValidationWarnings = (warnings: string[]) => {
    warnings.forEach(warning => {
      toast({
        title: 'Warning',
        description: warning,
        variant: 'default',
      });
    });
  };

  const validateAndSubmit = async <T>(
    schema: z.ZodSchema<T>,
    data: unknown,
    onSuccess: (data: T) => Promise<void>,
    context?: string
  ) => {
    const result = await validateWithEnhancedErrorHandling(schema, data, context);
    
    if (!result.success) {
      showValidationErrors(result.errors || []);
      return false;
    }

    if (result.warnings?.length) {
      showValidationWarnings(result.warnings);
    }

    try {
      await onSuccess(result.data!);
      return true;
    } catch (error) {
      toast({
        title: 'Submission Error',
        description: error instanceof Error ? error.message : 'Failed to submit form',
        variant: 'destructive',
      });
      return false;
    }
  };

  return {
    validateAndSubmit,
    showValidationErrors,
    showValidationWarnings
  };
};

// Async validation for unique name checking
export const createAsyncNameValidator = (
  existingNames: string[],
  itemType: string = 'item'
) => {
  return async (name: string): Promise<ValidationResult<string>> => {
    // Simulate async validation (e.g., API call)
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const normalizedName = name.toLowerCase().trim();
    
    if (!normalizedName) {
      return {
        success: false,
        errors: [new ValidationError(`${itemType} name is required`, 'name')]
      };
    }

    if (existingNames.includes(normalizedName)) {
      return {
        success: false,
        errors: [new ValidationError(
          `A ${itemType} with this name already exists`,
          'name',
          'DUPLICATE_NAME'
        )]
      };
    }

    // Check for reserved words
    const reservedWords = ['admin', 'system', 'default', 'null', 'undefined'];
    if (reservedWords.includes(normalizedName)) {
      return {
        success: false,
        errors: [new ValidationError(
          `"${name}" is a reserved word and cannot be used`,
          'name',
          'RESERVED_WORD'
        )]
      };
    }

    return {
      success: true,
      data: name.trim()
    };
  };
};