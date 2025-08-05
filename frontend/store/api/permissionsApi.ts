import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithRateLimit } from '../middleware/errorMiddleware';

interface Permission {
  key: string;
  name: string;
  description: string;
}

interface AvailablePermissions {
  [category: string]: Permission[];
}

interface GetAvailablePermissionsResponse {
  availablePermissions: AvailablePermissions;
}

interface UpdateStaffPermissionsRequest {
  staffId: string;
  permissions: string[];
}

interface UpdateStaffPermissionsResponse {
  message: string;
  staff: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    permissions: string[];
    status: string;
    clinicId: string;
    createdAt: string;
    updatedAt: string;
  };
}

export const permissionsApi = createApi({
  reducerPath: 'permissionsApi',
  baseQuery: baseQueryWithRateLimit,
  tagTypes: ['Permissions', 'StaffPermissions'],
  endpoints: (builder) => ({
    getAvailablePermissions: builder.query<GetAvailablePermissionsResponse, void>({
      query: () => '/staff/permissions/available',
      providesTags: ['Permissions'],
    }),
    updateStaffPermissions: builder.mutation<UpdateStaffPermissionsResponse, UpdateStaffPermissionsRequest>({
      query: ({ staffId, permissions }) => ({
        url: `/staff/${staffId}/permissions`,
        method: 'PUT',
        body: { permissions },
      }),
      invalidatesTags: ['StaffPermissions'],
    }),
  }),
});

export const {
  useGetAvailablePermissionsQuery,
  useUpdateStaffPermissionsMutation,
} = permissionsApi;