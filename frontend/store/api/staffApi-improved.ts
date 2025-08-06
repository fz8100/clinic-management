// PROPOSED IMPROVEMENT - Enhanced staff API with integrated images
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

// Enhanced User interface with image data
interface User {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  clinicId?: string;
  phoneNumber?: string;
  specialization?: string;
  department?: string;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
  lastActivity?: string;
  // 🚀 NEW: Integrated image data
  profileImage: {
    hasImage: boolean;
    imageUrl: string | null;
    s3Key: string | null;
    expiresAt: string | null;
  };
  // Legacy fields for backward compatibility
  profileImageS3Key?: string;
  profileImageUrl?: string;
}

interface StaffResponse {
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

interface GetStaffParams {
  search?: string;
  clinicId?: string;
  sortBy?: "status" | "createdAt" | "firstName" | "lastName";
  page?: number;
  limit?: number;
}

export const staffApi = createApi({
  reducerPath: "staffApi",
  baseQuery: baseQueryWithRateLimit,
  tagTypes: ["Staff", "StaffList"],
  endpoints: (builder) => ({
    // 🚀 IMPROVED: Now includes image data in single API call
    getStaff: builder.query<StaffResponse, GetStaffParams>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params.search) searchParams.append("search", params.search);
        if (params.clinicId) searchParams.append("clinicId", params.clinicId);
        if (params.sortBy) searchParams.append("sortBy", params.sortBy);
        if (params.page) searchParams.append("page", params.page.toString());
        if (params.limit) searchParams.append("limit", params.limit.toString());
        
        return {
          url: `/staff?${searchParams.toString()}`,
          method: 'GET'
        };
      },
      providesTags: (result) => {
        if (result?.staff) {
          return [
            "StaffList",
            ...result.staff.map(staff => ({ type: "Staff" as const, id: staff.userId }))
          ];
        }
        return ["StaffList"];
      },
      // Refresh URLs when they're close to expiring (50 minutes)
      keepUnusedDataFor: 50 * 60, // 50 minutes
    }),

    // 🚀 IMPROVED: Single staff member with image data
    getStaffMember: builder.query<{ staff: User }, string>({
      query: (staffId) => ({
        url: `/staff/${staffId}`,
        method: 'GET'
      }),
      providesTags: (result, error, staffId) => [
        { type: "Staff", id: staffId }
      ],
      keepUnusedDataFor: 50 * 60, // 50 minutes
    }),

    createStaff: builder.mutation({
      query: (newStaff) => ({
        url: '/staff',
        method: 'POST',
        body: newStaff,
      }),
      invalidatesTags: ["StaffList"],
    }),

    updateStaff: builder.mutation({
      query: ({ staffId, data }) => ({
        url: `/staff/${staffId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { staffId }) => [
        "StaffList",
        { type: "Staff", id: staffId }
      ],
    }),

    deleteStaff: builder.mutation({
      query: (staffId) => ({
        url: `/staff/${staffId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, staffId) => [
        "StaffList",
        { type: "Staff", id: staffId }
      ],
    }),
  }),
});

export const {
  useGetStaffQuery,
  useGetStaffMemberQuery,
  useCreateStaffMutation,
  useUpdateStaffMutation,
  useDeleteStaffMutation,
} = staffApi;

// 🚀 NEW: Helper hook for checking if image URL needs refresh
export const useStaffImageUrl = (staff: User) => {
  const now = new Date().getTime();
  const expiresAt = staff.profileImage.expiresAt ? new Date(staff.profileImage.expiresAt).getTime() : 0;
  const isExpiringSoon = expiresAt - now < 5 * 60 * 1000; // 5 minutes buffer
  
  return {
    imageUrl: staff.profileImage.imageUrl,
    hasImage: staff.profileImage.hasImage,
    isExpiringSoon,
    needsRefresh: isExpiringSoon && staff.profileImage.hasImage
  };
};