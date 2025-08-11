import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface TreatmentNote {
  noteId: string;
  patientId: string;
  clinicId: string;
  appointmentId: string;
  category: 'consultation' | 'diagnosis' | 'treatment' | 'medication' | 'procedure' | 'follow-up';
  content: string;
  date: string; // appointment date
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName: string;
}

export interface TreatmentNoteFilters {
  category?: string;
  priority?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  createdBy?: string;
  limit?: number;
  offset?: number;
}

export interface TreatmentNoteResponse {
  notes: TreatmentNote[];
  count: number;
  hasMore: boolean;
}

export interface CreateTreatmentNoteRequest {
  patientId: string;
  appointmentId: string; // Now required
  category?: 'consultation' | 'diagnosis' | 'treatment' | 'medication' | 'procedure' | 'follow-up';
  content: string;
}

export interface UpdateTreatmentNoteRequest {
  category?: 'consultation' | 'diagnosis' | 'treatment' | 'medication' | 'procedure' | 'follow-up';
  content?: string;
}

export const treatmentNotesApi = createApi({
  reducerPath: "treatmentNotesApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the treatment-notes path
    if (typeof args === 'string') {
      args = { url: `/treatment-notes${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/treatment-notes${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["TreatmentNote"],
  endpoints: (builder) => ({
    // Get treatment notes for a patient
    getTreatmentNotes: builder.query<TreatmentNoteResponse, { patientId: string } & TreatmentNoteFilters>({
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
      providesTags: ["TreatmentNote"],
    }),

    // Get single treatment note
    getTreatmentNote: builder.query<{ note: TreatmentNote }, { patientId: string; noteId: string }>({
      query: ({ patientId, noteId }) => `/${patientId}/${noteId}`,
      providesTags: (_result, _error, { noteId }) => [
        { type: "TreatmentNote", id: noteId },
      ],
    }),

    // Create treatment note
    createTreatmentNote: builder.mutation<
      { message: string; note: TreatmentNote },
      CreateTreatmentNoteRequest
    >({
      query: ({ patientId, ...data }) => ({
        url: `/${patientId}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["TreatmentNote"],
    }),

    // Update treatment note
    updateTreatmentNote: builder.mutation<
      { message: string; note: TreatmentNote },
      { patientId: string; noteId: string; data: UpdateTreatmentNoteRequest }
    >({
      query: ({ patientId, noteId, data }) => ({
        url: `/${patientId}/${noteId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { noteId }) => [
        "TreatmentNote",
        { type: "TreatmentNote", id: noteId },
      ],
    }),

    // Delete treatment note
    deleteTreatmentNote: builder.mutation<{ message: string }, { patientId: string; noteId: string }>({
      query: ({ patientId, noteId }) => ({
        url: `/${patientId}/${noteId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["TreatmentNote"],
    }),

    // Get treatment note for appointment
    getAppointmentTreatmentNote: builder.query<{ note: TreatmentNote | null; hasNote: boolean }, string>({
      query: (appointmentId) => `/appointment/${appointmentId}`,
      providesTags: (_result, _error, appointmentId) => [
        { type: "TreatmentNote", id: `appointment-${appointmentId}` },
      ],
    }),

    // Get treatment notes for patient access (for patient dashboard)
    getPatientTreatmentNotes: builder.query<TreatmentNoteResponse, string>({
      query: (patientId) => `/patient-access/${patientId}`,
      providesTags: (_result, _error, patientId) => [
        { type: "TreatmentNote", id: `patient-${patientId}` },
      ],
    }),
  }),
});

export const {
  useGetTreatmentNotesQuery,
  useGetTreatmentNoteQuery,
  useCreateTreatmentNoteMutation,
  useUpdateTreatmentNoteMutation,
  useDeleteTreatmentNoteMutation,
  useGetAppointmentTreatmentNoteQuery,
  useGetPatientTreatmentNotesQuery,
} = treatmentNotesApi;