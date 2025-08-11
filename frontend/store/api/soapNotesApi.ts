import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface BodyChartAnnotation {
  id: string;
  x: number; // Normalized coordinate (0-1)
  y: number; // Normalized coordinate (0-1)
  view: 'front-male' | 'back-male' | 'front-female' | 'back-female';
  markerType: string;
  note: string;
  createdAt: string;
}

export interface SOAPData {
  subjective: Record<string, any>;
  objective: Record<string, any>;
  assessment: Record<string, any>;
  plan: Record<string, any>;
}

export interface BodyChartData {
  annotations: BodyChartAnnotation[];
  selectedViews: ('front-male' | 'back-male' | 'front-female' | 'back-female')[];
}

export interface SOAPNote {
  noteId: string;
  patientId: string;
  appointmentId?: string;
  templateId: string;
  templateName: string;
  soapData: SOAPData;
  bodyChartData?: BodyChartData;
  clinicId: string;
  createdBy: string;
  createdByName: string;
  finalized: boolean;
  createdAt: string;
  updatedAt: string;
  finalizedAt?: string;
  finalizedBy?: string;
}

export interface CreateSOAPNoteRequest {
  patientId: string;
  appointmentId?: string;
  templateId: string;
  soapData: SOAPData;
  bodyChartData?: BodyChartData;
  finalized?: boolean;
}

export interface UpdateSOAPNoteRequest {
  soapData?: SOAPData;
  bodyChartData?: BodyChartData;
  finalized?: boolean;
}

export interface SOAPNotesResponse {
  soapNotes: SOAPNote[];
  count: number;
}

export interface AppointmentSOAPNotesResponse extends SOAPNotesResponse {
  appointment: any; // You can type this more specifically based on your appointment type
}

export const soapNotesApi = createApi({
  reducerPath: "soapNotesApi",
  baseQuery: (args, api, extraOptions) => {
    if (typeof args === 'string') {
      args = { url: `/soap-notes${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/soap-notes${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["SOAPNote"],
  endpoints: (builder) => ({
    // Get SOAP notes for a patient
    getPatientSOAPNotes: builder.query<SOAPNotesResponse, string>({
      query: (patientId) => `/patient/${patientId}`,
      providesTags: (_result, _error, patientId) => [
        { type: "SOAPNote", id: `patient-${patientId}` },
      ],
    }),

    // Get SOAP notes for an appointment
    getAppointmentSOAPNotes: builder.query<AppointmentSOAPNotesResponse, string>({
      query: (appointmentId) => `/appointment/${appointmentId}`,
      providesTags: (_result, _error, appointmentId) => [
        { type: "SOAPNote", id: `appointment-${appointmentId}` },
      ],
    }),

    // Get single SOAP note
    getSOAPNote: builder.query<{ soapNote: SOAPNote }, string>({
      query: (noteId) => `/${noteId}`,
      providesTags: (_result, _error, noteId) => [
        { type: "SOAPNote", id: noteId },
      ],
    }),

    // Create SOAP note
    createSOAPNote: builder.mutation<
      { message: string; soapNote: SOAPNote },
      CreateSOAPNoteRequest
    >({
      query: (data) => ({
        url: '/',
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { patientId, appointmentId }) => [
        "SOAPNote",
        { type: "SOAPNote", id: `patient-${patientId}` },
        ...(appointmentId ? [{ type: "SOAPNote" as const, id: `appointment-${appointmentId}` }] : []),
      ],
    }),

    // Update SOAP note
    updateSOAPNote: builder.mutation<
      { message: string; soapNote: SOAPNote },
      { noteId: string; data: UpdateSOAPNoteRequest }
    >({
      query: ({ noteId, data }) => ({
        url: `/${noteId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { noteId }) => [
        "SOAPNote",
        { type: "SOAPNote", id: noteId },
      ],
    }),

    // Delete SOAP note
    deleteSOAPNote: builder.mutation<{ message: string }, string>({
      query: (noteId) => ({
        url: `/${noteId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["SOAPNote"],
    }),

    // Finalize SOAP note
    finalizeSOAPNote: builder.mutation<
      { message: string; soapNote: SOAPNote },
      string
    >({
      query: (noteId) => ({
        url: `/${noteId}/finalize`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, noteId) => [
        "SOAPNote",
        { type: "SOAPNote", id: noteId },
      ],
    }),
  }),
});

export const {
  useGetPatientSOAPNotesQuery,
  useGetAppointmentSOAPNotesQuery,
  useGetSOAPNoteQuery,
  useCreateSOAPNoteMutation,
  useUpdateSOAPNoteMutation,
  useDeleteSOAPNoteMutation,
  useFinalizeSOAPNoteMutation,
} = soapNotesApi;