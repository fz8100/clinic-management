import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

export interface TreatmentNote {
  noteId: string;
  patientId: string;
  clinicId: string;
  appointmentId?: string;
  category: 'consultation' | 'diagnosis' | 'treatment' | 'medication' | 'procedure' | 'follow-up';
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high';
  isPrivate: boolean;
  attachments?: string[];
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  createdByName: string;
  updatedByName: string;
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
  appointmentId?: string;
  category: 'consultation' | 'diagnosis' | 'treatment' | 'medication' | 'procedure' | 'follow-up';
  title: string;
  content: string;
  priority?: 'low' | 'medium' | 'high';
  isPrivate?: boolean;
  attachments?: string[];
  tags?: string[];
}

export interface UpdateTreatmentNoteRequest {
  category?: 'consultation' | 'diagnosis' | 'treatment' | 'medication' | 'procedure' | 'follow-up';
  title?: string;
  content?: string;
  priority?: 'low' | 'medium' | 'high';
  isPrivate?: boolean;
  attachments?: string[];
  tags?: string[];
}

export const treatmentNotesApi = createApi({
  reducerPath: "treatmentNotesApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }/treatment-notes`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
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
  }),
});

export const {
  useGetTreatmentNotesQuery,
  useGetTreatmentNoteQuery,
  useCreateTreatmentNoteMutation,
  useUpdateTreatmentNoteMutation,
  useDeleteTreatmentNoteMutation,
} = treatmentNotesApi;