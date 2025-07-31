import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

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
  baseQuery: baseQueryWithRateLimit,
  tagTypes: ["Alert", "InventoryAlert"],
  endpoints: (builder) => ({
    // Get alerts for clinic with 5-minute caching
    getAlerts: builder.query<AlertResponse, { clinicId?: string; onlyUnread?: boolean }>({
      query: ({ clinicId, onlyUnread }) => ({
        url: "/alerts",
        params: {
          ...(clinicId && { clinicId }),
          ...(onlyUnread && { onlyUnread }),
        },
      }),
      providesTags: (result, error, { clinicId }) => [
        { type: "Alert", id: "LIST" },
        { type: "Alert", id: clinicId },
        "InventoryAlert",
      ],
      keepUnusedDataFor: 300, // 5 minutes cache
      // Only refetch if data is older than 5 minutes or on focus/reconnect after 5 minutes
      refetchOnFocus: false,
      refetchOnReconnect: true,
      refetchOnMountOrArgChange: 300, // 5 minutes
    }),

    // Mark alert as read
    markAlertAsRead: builder.mutation<{ success: boolean }, { alertId: string; clinicId?: string }>({
      query: ({ alertId }) => ({
        url: `/alerts/${alertId}/read`,
        method: "PUT",
      }),
      invalidatesTags: (result, error, { clinicId }) => [
        { type: "Alert", id: "LIST" },
        { type: "Alert", id: clinicId },
      ],
      // Optimistic update for immediate UI feedback
      async onQueryStarted({ alertId, clinicId }, { dispatch, queryFulfilled }) {
        const patchResults: any[] = [];
        
        // Update both unread and all alerts queries
        const queries = [
          { clinicId, onlyUnread: true },
          { clinicId, onlyUnread: false },
          { clinicId: clinicId || "" },
        ];

        queries.forEach(queryArgs => {
          const patchResult = dispatch(
            alertsApi.util.updateQueryData('getAlerts', queryArgs, (draft) => {
              const alert = draft.alerts.find(a => a.alertId === alertId);
              if (alert) {
                alert.isRead = true;
              }
            })
          );
          if (patchResult) patchResults.push(patchResult);
        });

        try {
          await queryFulfilled;
        } catch {
          patchResults.forEach(patchResult => patchResult.undo());
        }
      },
    }),

    // Clear all alerts for user
    clearAllAlerts: builder.mutation<{ success: boolean }, { clinicId?: string }>({
      query: ({ clinicId }) => ({
        url: "/alerts/clear",
        method: "DELETE",
        body: { clinicId },
      }),
      invalidatesTags: (result, error, { clinicId }) => [
        { type: "Alert", id: "LIST" },
        { type: "Alert", id: clinicId },
        "InventoryAlert",
      ],
    }),

    // Dismiss specific alert
    dismissAlert: builder.mutation<{ success: boolean }, { alertId: string; clinicId?: string }>({
      query: ({ alertId }) => ({
        url: `/alerts/${alertId}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, { clinicId }) => [
        { type: "Alert", id: "LIST" },
        { type: "Alert", id: clinicId },
      ],
      // Optimistic update for immediate UI feedback
      async onQueryStarted({ alertId, clinicId }, { dispatch, queryFulfilled }) {
        const patchResults: any[] = [];
        
        // Update both unread and all alerts queries
        const queries = [
          { clinicId, onlyUnread: true },
          { clinicId, onlyUnread: false },
          { clinicId: clinicId || "" },
        ];

        queries.forEach(queryArgs => {
          const patchResult = dispatch(
            alertsApi.util.updateQueryData('getAlerts', queryArgs, (draft) => {
              draft.alerts = draft.alerts.filter(a => a.alertId !== alertId);
              draft.count = Math.max(0, draft.count - 1);
            })
          );
          if (patchResult) patchResults.push(patchResult);
        });

        try {
          await queryFulfilled;
        } catch {
          patchResults.forEach(patchResult => patchResult.undo());
        }
      },
    }),
  }),
});

export const {
  useGetAlertsQuery,
  useMarkAlertAsReadMutation,
  useClearAllAlertsMutation,
  useDismissAlertMutation,
} = alertsApi;