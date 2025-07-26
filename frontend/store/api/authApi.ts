import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { User } from "../slices/authSlice";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  message: string;
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: "super_admin" | "clinic_admin" | "staff" | "patient";
  clinicId?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
}

interface RegisterResponse {
  message: string;
  user: User;
}

interface RefreshTokenRequest {
  refreshToken: string;
}

interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

interface ForgotPasswordRequest {
  email: string;
}

interface ForgotPasswordResponse {
  message: string;
  previewUrl?: string; // For development
}

interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

interface ResetPasswordResponse {
  message: string;
}

interface VerifyResetTokenResponse {
  valid: boolean;
  error?: string;
  expiresIn?: number;
  userName?: string;
}

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the auth path
    if (typeof args === 'string') {
      args = { url: `/auth${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/auth${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["User"],
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: "/login",
        method: "POST",
        body: credentials,
      }),
    }),

    register: builder.mutation<RegisterResponse, RegisterRequest>({
      query: (userData) => ({
        url: "/register",
        method: "POST",
        body: userData,
      }),
    }),

    logout: builder.mutation<{ message: string }, void>({
      query: () => ({
        url: "/logout",
        method: "POST",
      }),
    }),

    refreshToken: builder.mutation<RefreshTokenResponse, RefreshTokenRequest>({
      query: (data) => ({
        url: "/refresh",
        method: "POST",
        body: data,
      }),
    }),

    changePassword: builder.mutation<
      { message: string },
      ChangePasswordRequest
    >({
      query: (data) => ({
        url: "/change-password",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),

    getProfile: builder.query<{ user: User }, void>({
      query: () => "/profile",
      providesTags: ["User"],
    }),

    // Password reset endpoints
    forgotPassword: builder.mutation<ForgotPasswordResponse, ForgotPasswordRequest>({
      query: (data) => ({
        url: "/forgot-password",
        method: "POST",
        body: data,
      }),
    }),

    resetPassword: builder.mutation<ResetPasswordResponse, ResetPasswordRequest>({
      query: (data) => ({
        url: "/reset-password",
        method: "POST",
        body: data,
      }),
    }),

    verifyResetToken: builder.query<VerifyResetTokenResponse, string>({
      query: (token) => `/verify-reset-token/${token}`,
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useRefreshTokenMutation,
  useChangePasswordMutation,
  useGetProfileQuery,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyResetTokenQuery,
} = authApi;
