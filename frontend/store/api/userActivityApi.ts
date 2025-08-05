import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface UserActivity {
  id: string;
  userId: string;
  action: string;
  description: string;
  type: 'login' | 'profile_update' | 'appointment' | 'patient_interaction' | 'system';
  timestamp: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

export interface UserActivityResponse {
  activities: UserActivity[];
  total: number;
  page: number;
  limit: number;
}

export interface UserActivityParams {
  userId: string;
  page?: number;
  limit?: number;
  type?: string;
  startDate?: string;
  endDate?: string;
}

export const userActivityApi = createApi({
  reducerPath: "userActivityApi",
  baseQuery: baseQueryWithRateLimit,
  tagTypes: ["UserActivity"],
  endpoints: (builder) => ({
    getUserActivity: builder.query<UserActivityResponse, UserActivityParams>({
      query: ({ userId, page = 1, limit = 10, type, startDate, endDate }) => ({
        url: `/users/${userId}/activity`,
        method: 'GET',
        params: {
          page,
          limit,
          ...(type && { type }),
          ...(startDate && { startDate }),
          ...(endDate && { endDate }),
        },
      }),
      providesTags: (result, error, { userId }) => [
        { type: "UserActivity" as const, id: userId },
        { type: "UserActivity" as const, id: "LIST" },
      ],
      keepUnusedDataFor: 300, // 5 minutes cache
    }),

    logUserActivity: builder.mutation<{ success: boolean; message: string }, Omit<UserActivity, 'id' | 'timestamp'>>({
      query: (activityData) => ({
        url: `/users/${activityData.userId}/activity`,
        method: 'POST',
        body: activityData,
      }),
      invalidatesTags: (result, error, { userId }) => [
        { type: "UserActivity" as const, id: userId },
        { type: "UserActivity" as const, id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetUserActivityQuery,
  useLogUserActivityMutation,
} = userActivityApi;