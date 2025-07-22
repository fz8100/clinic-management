import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

export interface Alert {
  alertId: string;
  type: 'inventory' | 'appointments' | 'financial' | 'system';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  actionText: string;
  actionUrl: string;
  createdAt: string;
  isRead: boolean;
}

export interface AlertResponse {
  alerts: Alert[];
  count: number;
}

export const alertsApi = createApi({
  reducerPath: "alertsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Alert"],
  endpoints: (builder) => ({
    // Get alerts for clinic
    getAlerts: builder.query<AlertResponse, { clinicId?: string; onlyUnread?: boolean }>({
      query: ({ clinicId, onlyUnread }) => ({
        url: "/alerts",
        params: {
          ...(clinicId && { clinicId }),
          ...(onlyUnread && { onlyUnread }),
        },
      }),
      providesTags: ["Alert"],
    }),

    // Mark alert as read
    markAlertAsRead: builder.mutation<{ success: boolean }, { alertId: string }>({
      query: ({ alertId }) => ({
        url: `/alerts/${alertId}/read`,
        method: "PUT",
      }),
      invalidatesTags: ["Alert"],
    }),

    // Clear all alerts for user
    clearAllAlerts: builder.mutation<{ success: boolean }, { clinicId?: string }>({
      query: ({ clinicId }) => ({
        url: "/alerts/clear",
        method: "DELETE",
        body: { clinicId },
      }),
      invalidatesTags: ["Alert"],
    }),

    // Dismiss specific alert
    dismissAlert: builder.mutation<{ success: boolean }, { alertId: string }>({
      query: ({ alertId }) => ({
        url: `/alerts/${alertId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Alert"],
    }),
  }),
});

export const {
  useGetAlertsQuery,
  useMarkAlertAsReadMutation,
  useClearAllAlertsMutation,
  useDismissAlertMutation,
} = alertsApi;