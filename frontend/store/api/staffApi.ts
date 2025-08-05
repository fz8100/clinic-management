import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { User } from "../slices/authSlice";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

interface StaffSearchParams {
  search?: string;
  clinicId?: string;
  limit?: number;
  page?: number;
  sortBy?: string;
}

interface StaffCreateData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  specialization?: string;
  department?: string;
  role?: string;
  staffRole?: string;
  bio?: string;
  clinicId?: string;
  generateCredentials?: boolean;
  username?: string;
  password?: string;
}

interface StaffUpdateData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  specialization?: string;
  department?: string;
  staffRole?: string;
  status?: "active" | "inactive" | "suspended";
}

interface StaffResponse {
  staff: User;
}

interface StaffListResponse {
  staff: User[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface StaffCreateResponse {
  message: string;
  staff: User;
  credentials?: {
    username: string;
    password: string;
  };
}

interface StaffUpdateResponse {
  message: string;
  staff: User;
}

interface StaffDeleteResponse {
  message: string;
}

export const staffApi = createApi({
  reducerPath: "staffApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the staff path
    if (typeof args === 'string') {
      args = { url: `/staff${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/staff${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["Staff"],
  endpoints: (builder) => ({
    getStaff: builder.query<StaffListResponse, StaffSearchParams | void>({
      query: (params) => ({
        url: "/",
        params: params || {},
      }),
      providesTags: ["Staff"],
    }),
    getStaffById: builder.query<StaffResponse, string>({
      query: (staffId) => `/${staffId}`,
      providesTags: ["Staff"],
    }),
    createStaff: builder.mutation<StaffCreateResponse, StaffCreateData>({
      query: (data) => ({
        url: "/",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Staff"],
    }),
    updateStaff: builder.mutation<
      StaffUpdateResponse,
      { staffId: string; data: StaffUpdateData }
    >({
      query: ({ staffId, data }) => ({
        url: `/${staffId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Staff"],
    }),
    deleteStaff: builder.mutation<StaffDeleteResponse, string>({
      query: (staffId) => ({
        url: `/${staffId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Staff"],
    }),
  }),
});

export const {
  useGetStaffQuery,
  useGetStaffByIdQuery,
  useCreateStaffMutation,
  useUpdateStaffMutation,
  useDeleteStaffMutation,
} = staffApi;
