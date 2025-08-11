import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface UserPreferences {
  defaultSOAPTemplate?: string;
  theme: 'light' | 'dark';
  language: 'en' | 'es' | 'fr' | 'ar';
}

export interface UpdateUserPreferencesRequest {
  defaultSOAPTemplate?: string;
  theme?: 'light' | 'dark';
  language?: 'en' | 'es' | 'fr' | 'ar';
}

export const userPreferencesApi = createApi({
  reducerPath: "userPreferencesApi",
  baseQuery: (args, api, extraOptions) => {
    if (typeof args === 'string') {
      args = { url: `/users${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/users${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["UserPreferences"],
  endpoints: (builder) => ({
    // Get user preferences
    getUserPreferences: builder.query<{ preferences: UserPreferences }, void>({
      query: () => '/preferences',
      providesTags: ["UserPreferences"],
    }),

    // Update user preferences
    updateUserPreferences: builder.mutation<
      { message: string; preferences: UserPreferences },
      UpdateUserPreferencesRequest
    >({
      query: (data) => ({
        url: '/preferences',
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["UserPreferences"],
    }),
  }),
});

export const {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesMutation,
} = userPreferencesApi;