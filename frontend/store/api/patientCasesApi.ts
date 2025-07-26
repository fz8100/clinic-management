import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface PatientCase {
  caseId: string;
  patientId: string;
  clinicId: string;
  caseName: string;
  type: string;
  description?: string;
  status: 'active' | 'closed' | 'on-hold';
  priority: 'low' | 'medium' | 'high';
  includeCancelled: boolean;
  includeNoShow: boolean;
  referral: boolean;
  referralSource?: string;
  referralDate?: string;
  notes?: string;
  startDate: string;
  endDate?: string;
  estimatedCost?: number;
  actualCost?: number;
  appointments: string[];
  files: string[];
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  createdByName: string;
  updatedByName: string;
}

export interface CaseFilters {
  status?: string;
  type?: string;
  priority?: string;
  referral?: boolean;
  search?: string;
  startDate?: string;
  endDate?: string;
  createdBy?: string;
  limit?: number;
  offset?: number;
}

export interface CaseResponse {
  cases: PatientCase[];
  count: number;
  hasMore: boolean;
}

export interface CreateCaseRequest {
  patientId: string;
  caseName: string;
  type: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high';
  includeCancelled?: boolean;
  includeNoShow?: boolean;
  referral?: boolean;
  referralSource?: string;
  referralDate?: string;
  notes?: string;
  startDate?: string;
  estimatedCost?: number;
  tags?: string[];
}

export interface UpdateCaseRequest {
  caseName?: string;
  type?: string;
  description?: string;
  status?: 'active' | 'closed' | 'on-hold';
  priority?: 'low' | 'medium' | 'high';
  includeCancelled?: boolean;
  includeNoShow?: boolean;
  referral?: boolean;
  referralSource?: string;
  referralDate?: string;
  notes?: string;
  endDate?: string;
  estimatedCost?: number;
  actualCost?: number;
  tags?: string[];
}

export interface AddAppointmentToCaseRequest {
  appointmentId: string;
  includeCancelled?: boolean;
  includeNoShow?: boolean;
}

export const patientCasesApi = createApi({
  reducerPath: "patientCasesApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the cases path
    if (typeof args === 'string') {
      args = { url: `/cases${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/cases${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["PatientCase"],
  endpoints: (builder) => ({
    // Get cases for a patient
    getPatientCases: builder.query<CaseResponse, { patientId: string } & CaseFilters>({
      query: ({ patientId, ...filters }) => {
        // Filter out undefined values to prevent empty query parameters
        const cleanParams = Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value !== undefined && value !== null)
        );
        return {
          url: `/${patientId}`,
          params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
        };
      },
      providesTags: ["PatientCase"],
    }),

    // Get single case
    getPatientCase: builder.query<{ case: PatientCase }, { patientId: string; caseId: string }>({
      query: ({ patientId, caseId }) => `/${patientId}/${caseId}`,
      providesTags: (_result, _error, { caseId }) => [
        { type: "PatientCase", id: caseId },
      ],
    }),

    // Create case
    createPatientCase: builder.mutation<
      { message: string; case: PatientCase },
      CreateCaseRequest
    >({
      query: ({ patientId, ...data }) => ({
        url: `/${patientId}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["PatientCase"],
    }),

    // Update case
    updatePatientCase: builder.mutation<
      { message: string; case: PatientCase },
      { patientId: string; caseId: string; data: UpdateCaseRequest }
    >({
      query: ({ patientId, caseId, data }) => ({
        url: `/${patientId}/${caseId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { caseId }) => [
        "PatientCase",
        { type: "PatientCase", id: caseId },
      ],
    }),

    // Delete case
    deletePatientCase: builder.mutation<{ message: string }, { patientId: string; caseId: string }>({
      query: ({ patientId, caseId }) => ({
        url: `/${patientId}/${caseId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PatientCase"],
    }),

    // Add appointment to case
    addAppointmentToCase: builder.mutation<
      { message: string },
      { patientId: string; caseId: string; data: AddAppointmentToCaseRequest }
    >({
      query: ({ patientId, caseId, data }) => ({
        url: `/${patientId}/${caseId}/appointments`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { caseId }) => [
        "PatientCase",
        { type: "PatientCase", id: caseId },
      ],
    }),

    // Remove appointment from case
    removeAppointmentFromCase: builder.mutation<
      { message: string },
      { patientId: string; caseId: string; appointmentId: string }
    >({
      query: ({ patientId, caseId, appointmentId }) => ({
        url: `/${patientId}/${caseId}/appointments/${appointmentId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { caseId }) => [
        "PatientCase",
        { type: "PatientCase", id: caseId },
      ],
    }),
  }),
});

export const {
  useGetPatientCasesQuery,
  useGetPatientCaseQuery,
  useCreatePatientCaseMutation,
  useUpdatePatientCaseMutation,
  useDeletePatientCaseMutation,
  useAddAppointmentToCaseMutation,
  useRemoveAppointmentFromCaseMutation,
} = patientCasesApi;