import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4379/api';

export interface DayHours {
  enabled: boolean;
  openTime: string; // Format: "HH:mm"
  closeTime: string; // Format: "HH:mm"
}

export interface BusinessDetails {
  businessName: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  contact: {
    phone: string;
    email: string;
    website: string;
  };
  taxInfo: {
    taxId: string;
    businessType: string;
  };
  branding: {
    logo: string;
    colors: {
      primary: string;
      secondary: string;
    };
  };
}

export interface OperatingHours {
  timezone: string;
  hours: {
    monday: DayHours;
    tuesday: DayHours;
    wednesday: DayHours;
    thursday: DayHours;
    friday: DayHours;
    saturday: DayHours;
    sunday: DayHours;
  };
}

export interface InventoryCategory {
  id: string;
  name: string;
  enabled: boolean;
  taxPercentage: number;
  isDefault?: boolean;
}

export interface ConsultationType {
  id: string;
  name: string;
  enabled: boolean;
  taxPercentage: number;
  isDefault?: boolean;
}

export interface ClinicOfferings {
  inventoryCategories: {
    enabledCategories: InventoryCategory[];
    customCategories: InventoryCategory[];
  };
  consultationTypes: {
    enabledTypes: ConsultationType[];
    customTypes: ConsultationType[];
  };
}

export interface ClinicPreferences {
  taxPreferences: {
    defaultTaxRate: number;
    taxCalculationMethod: 'inclusive' | 'exclusive';
  };
  inventoryCategories: string[];
  notificationSettings: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    appointmentReminders: boolean;
  };
}

export interface ClinicConfiguration {
  clinicId: string;
  businessDetails: BusinessDetails;
  operatingHours: OperatingHours;
  clinicOfferings: ClinicOfferings;
  preferences: ClinicPreferences;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ClinicConfigurationResponse {
  configuration: ClinicConfiguration;
}

export interface CalendarBounds {
  minTime: string;
  maxTime: string;
  operatingDays: string[];
}

export interface CalendarBoundsResponse {
  calendarBounds: CalendarBounds;
}

export interface UpdateBusinessDetailsRequest {
  businessName?: string;
  address?: Partial<BusinessDetails['address']>;
  contact?: Partial<BusinessDetails['contact']>;
  taxInfo?: Partial<BusinessDetails['taxInfo']>;
  branding?: Partial<BusinessDetails['branding']>;
}

export interface UpdateOperatingHoursRequest {
  hours?: Partial<OperatingHours['hours']>;
  timezone?: string;
}

export interface UpdatePreferencesRequest {
  taxPreferences?: Partial<ClinicPreferences['taxPreferences']>;
  inventoryCategories?: string[];
  notificationSettings?: Partial<ClinicPreferences['notificationSettings']>;
}

export interface UpdateInventoryCategoriesRequest {
  enabledCategories?: InventoryCategory[];
  customCategories?: InventoryCategory[];
}

export interface UpdateConsultationTypesRequest {
  enabledTypes?: ConsultationType[];
  customTypes?: ConsultationType[];
}

export interface UpdateConfigurationRequest {
  businessDetails?: Partial<BusinessDetails>;
  operatingHours?: Partial<OperatingHours>;
  clinicOfferings?: Partial<ClinicOfferings>;
  preferences?: Partial<ClinicPreferences>;
}

export interface EnabledCategory {
  value: string;
  label: string;
  taxPercentage: number;
}

export interface EnabledConsultationType {
  value: string;
  label: string;
  taxPercentage: number;
}

export interface EnabledCategoriesResponse {
  categories: EnabledCategory[];
}

export interface EnabledConsultationTypesResponse {
  consultationTypes: EnabledConsultationType[];
}

export const clinicConfigurationApi = createApi({
  reducerPath: 'clinicConfigurationApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/clinic-configuration`,
    credentials: 'include',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as any).auth.accessToken;
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['ClinicConfiguration', 'CalendarBounds', 'EnabledCategories', 'EnabledConsultationTypes'],
  endpoints: (builder) => ({
    // Get complete clinic configuration
    getClinicConfiguration: builder.query<ClinicConfigurationResponse, void>({
      query: () => '',
      providesTags: ['ClinicConfiguration'],
    }),

    // Update complete configuration
    updateClinicConfiguration: builder.mutation<
      { message: string; configuration: ClinicConfiguration },
      UpdateConfigurationRequest
    >({
      query: (configuration) => ({
        url: '',
        method: 'POST',
        body: configuration,
      }),
      invalidatesTags: ['ClinicConfiguration', 'CalendarBounds'],
    }),

    // Update business details only
    updateBusinessDetails: builder.mutation<
      { message: string; configuration: ClinicConfiguration },
      UpdateBusinessDetailsRequest
    >({
      query: (businessDetails) => ({
        url: 'business-details',
        method: 'PATCH',
        body: businessDetails,
      }),
      invalidatesTags: ['ClinicConfiguration'],
    }),

    // Update operating hours only
    updateOperatingHours: builder.mutation<
      { message: string; configuration: ClinicConfiguration },
      UpdateOperatingHoursRequest
    >({
      query: (operatingHours) => ({
        url: 'operating-hours',
        method: 'PATCH',
        body: operatingHours,
      }),
      invalidatesTags: ['ClinicConfiguration', 'CalendarBounds'],
    }),

    // Update preferences only
    updatePreferences: builder.mutation<
      { message: string; configuration: ClinicConfiguration },
      UpdatePreferencesRequest
    >({
      query: (preferences) => ({
        url: 'preferences',
        method: 'PATCH',
        body: preferences,
      }),
      invalidatesTags: ['ClinicConfiguration'],
    }),

    // Get calendar bounds for calendar integration
    getCalendarBounds: builder.query<CalendarBoundsResponse, void>({
      query: () => 'calendar-bounds',
      providesTags: ['CalendarBounds'],
    }),

    // Update inventory categories configuration
    updateInventoryCategories: builder.mutation<
      { message: string; configuration: ClinicConfiguration },
      UpdateInventoryCategoriesRequest
    >({
      query: (inventoryCategories) => ({
        url: 'inventory-categories',
        method: 'PATCH',
        body: inventoryCategories,
      }),
      invalidatesTags: ['ClinicConfiguration', 'EnabledCategories'],
    }),

    // Update consultation types configuration
    updateConsultationTypes: builder.mutation<
      { message: string; configuration: ClinicConfiguration },
      UpdateConsultationTypesRequest
    >({
      query: (consultationTypes) => ({
        url: 'consultation-types',
        method: 'PATCH',
        body: consultationTypes,
      }),
      invalidatesTags: ['ClinicConfiguration', 'EnabledConsultationTypes'],
    }),

    // Get enabled inventory categories for dropdowns
    getEnabledInventoryCategories: builder.query<EnabledCategoriesResponse, void>({
      query: () => 'enabled-inventory-categories',
      providesTags: ['EnabledCategories'],
    }),

    // Get enabled consultation types for dropdowns
    getEnabledConsultationTypes: builder.query<EnabledConsultationTypesResponse, void>({
      query: () => 'enabled-consultation-types',
      providesTags: ['EnabledConsultationTypes'],
    }),
  }),
});

export const {
  useGetClinicConfigurationQuery,
  useUpdateClinicConfigurationMutation,
  useUpdateBusinessDetailsMutation,
  useUpdateOperatingHoursMutation,
  useUpdatePreferencesMutation,
  useGetCalendarBoundsQuery,
  useUpdateInventoryCategoriesMutation,
  useUpdateConsultationTypesMutation,
  useGetEnabledInventoryCategoriesQuery,
  useGetEnabledConsultationTypesQuery,
} = clinicConfigurationApi;

// Selectors for convenience
export const selectBusinessDetails = (data: ClinicConfigurationResponse | undefined) => 
  data?.configuration?.businessDetails;

export const selectOperatingHours = (data: ClinicConfigurationResponse | undefined) => 
  data?.configuration?.operatingHours;

export const selectClinicOfferings = (data: ClinicConfigurationResponse | undefined) => 
  data?.configuration?.clinicOfferings;

export const selectInventoryCategories = (data: ClinicConfigurationResponse | undefined) => 
  data?.configuration?.clinicOfferings?.inventoryCategories;

export const selectConsultationTypes = (data: ClinicConfigurationResponse | undefined) => 
  data?.configuration?.clinicOfferings?.consultationTypes;

export const selectPreferences = (data: ClinicConfigurationResponse | undefined) => 
  data?.configuration?.preferences;