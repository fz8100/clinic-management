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
    getAlerts: builder.query<AlertResponse, { clinicId?: string }>({
      query: ({ clinicId }) => ({
        url: "/alerts",
        params: {
          ...(clinicId && { clinicId }),
        },
      }),
      providesTags: ["Alert"],
    }),
  }),
});

export const {
  useGetAlertsQuery,
} = alertsApi;