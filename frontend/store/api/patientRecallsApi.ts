import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface PatientRecall {
  recallId: string;
  patientId: string;
  clinicId: string;
  type: 'checkup' | 'followup' | 'vaccination' | 'screening';
  title: string;
  description?: string;
  dueDate: string;
  status: 'pending' | 'overdue' | 'scheduled' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  appointmentId?: string;
  reminderIntervalDays: number;
  autoSendReminder: boolean;
  lastNotified?: string;
  notificationCount: number;
  notificationMethod: 'email' | 'sms' | 'both' | 'none';
  notes?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  createdByName: string;
  updatedByName: string;
}

export interface RecallFilters {
  type?: string;
  status?: string;
  priority?: string;
  search?: string;
  dueBefore?: string;
  dueAfter?: string;
  overdue?: boolean;
  createdBy?: string;
  limit?: number;
  offset?: number;
}

export interface RecallResponse {
  recalls: PatientRecall[];
  count: number;
  hasMore: boolean;
}

export interface CreateRecallRequest {
  patientId: string;
  type: 'checkup' | 'followup' | 'vaccination' | 'screening';
  title: string;
  description?: string;
  dueDate: string;
  priority?: 'low' | 'medium' | 'high';
  reminderIntervalDays?: number;
  autoSendReminder?: boolean;
  notificationMethod?: 'email' | 'sms' | 'both' | 'none';
  notes?: string;
  tags?: string[];
}

export interface UpdateRecallRequest {
  type?: 'checkup' | 'followup' | 'vaccination' | 'screening';
  title?: string;
  description?: string;
  dueDate?: string;
  status?: 'pending' | 'overdue' | 'scheduled' | 'completed' | 'cancelled';
  priority?: 'low' | 'medium' | 'high';
  appointmentId?: string;
  reminderIntervalDays?: number;
  autoSendReminder?: boolean;
  notificationMethod?: 'email' | 'sms' | 'both' | 'none';
  notes?: string;
  tags?: string[];
}

export interface SendRecallNotificationRequest {
  method?: 'email' | 'sms' | 'both';
  customMessage?: string;
}

export interface RecallStats {
  total: number;
  pending: number;
  overdue: number;
  scheduled: number;
  completed: number;
  cancelled: number;
}

export const patientRecallsApi = createApi({
  reducerPath: "patientRecallsApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the recalls path
    if (typeof args === 'string') {
      args = { url: `/recalls${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/recalls${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["PatientRecall"],
  endpoints: (builder) => ({
    // Get recalls for a patient
    getPatientRecalls: builder.query<RecallResponse, { patientId: string } & RecallFilters>({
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
      providesTags: ["PatientRecall"],
    }),

    // Get single recall
    getPatientRecall: builder.query<{ recall: PatientRecall }, { patientId: string; recallId: string }>({
      query: ({ patientId, recallId }) => `/${patientId}/${recallId}`,
      providesTags: (_result, _error, { recallId }) => [
        { type: "PatientRecall", id: recallId },
      ],
    }),

    // Create recall
    createPatientRecall: builder.mutation<
      { message: string; recall: PatientRecall },
      CreateRecallRequest
    >({
      query: ({ patientId, ...data }) => ({
        url: `/${patientId}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["PatientRecall"],
    }),

    // Update recall
    updatePatientRecall: builder.mutation<
      { message: string; recall: PatientRecall },
      { patientId: string; recallId: string; data: UpdateRecallRequest }
    >({
      query: ({ patientId, recallId, data }) => ({
        url: `/${patientId}/${recallId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { recallId }) => [
        "PatientRecall",
        { type: "PatientRecall", id: recallId },
      ],
    }),

    // Delete recall
    deletePatientRecall: builder.mutation<{ message: string }, { patientId: string; recallId: string }>({
      query: ({ patientId, recallId }) => ({
        url: `/${patientId}/${recallId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PatientRecall"],
    }),

    // Send recall notification
    sendRecallNotification: builder.mutation<
      { message: string },
      { patientId: string; recallId: string; data?: SendRecallNotificationRequest }
    >({
      query: ({ patientId, recallId, data = {} }) => ({
        url: `/${patientId}/${recallId}/notify`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { recallId }) => [
        "PatientRecall",
        { type: "PatientRecall", id: recallId },
      ],
    }),

    // Get recall statistics for a patient
    getPatientRecallStats: builder.query<RecallStats, { patientId: string }>({
      query: ({ patientId }) => `/${patientId}/stats`,
      providesTags: ["PatientRecall"],
    }),
  }),
});

export const {
  useGetPatientRecallsQuery,
  useGetPatientRecallQuery,
  useCreatePatientRecallMutation,
  useUpdatePatientRecallMutation,
  useDeletePatientRecallMutation,
  useSendRecallNotificationMutation,
  useGetPatientRecallStatsQuery,
} = patientRecallsApi;