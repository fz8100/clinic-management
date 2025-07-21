import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { User } from "../slices/authSlice";

interface GetUsersParams {
  limit?: number;
  lastEvaluatedKey?: string;
  role?: string;
  status?: string;
}

interface GetUsersResponse {
  users: User[];
  lastEvaluatedKey?: string;
  count: number;
}

interface UpdateUserRequest {
  userId: string;
  data: Partial<User>;
}

interface ApprovalRequest {
  userId: string;
  action: "approve" | "reject";
  reason?: string;
}

export const usersApi = createApi({
  reducerPath: "usersApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }/users`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["User", "UserList"],
  endpoints: (builder) => ({
    getUsers: builder.query<GetUsersResponse, GetUsersParams | void>({
      query: (params) => ({
        url: "/",
        params: params || {},
      }),
      providesTags: ["UserList"],
    }),

    getClinicUsers: builder.query<
      GetUsersResponse,
      { clinicId: string } & GetUsersParams
    >({
      query: ({ clinicId, ...params }) => ({
        url: `/clinic/${clinicId}`,
        params,
      }),
      providesTags: ["UserList"],
    }),

    getUserById: builder.query<{ user: User }, string>({
      query: (userId) => `/${userId}`,
      providesTags: (result, error, userId) => [{ type: "User", id: userId }],
    }),

    updateUser: builder.mutation<
      { message: string; user: User },
      UpdateUserRequest
    >({
      query: ({ userId, data }) => ({
        url: `/${userId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { userId }) => [
        { type: "User", id: userId },
        "UserList",
      ],
    }),

    approveUser: builder.mutation<
      { message: string; userId: string; newStatus: string },
      ApprovalRequest
    >({
      query: ({ userId, ...data }) => ({
        url: `/${userId}/approval`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (result, error, { userId }) => [
        { type: "User", id: userId },
        "UserList",
      ],
    }),

    deleteUser: builder.mutation<
      { message: string },
      { userId: string; permanent?: boolean }
    >({
      query: ({ userId, permanent = false }) => ({
        url: `/${userId}`,
        method: "DELETE",
        params: { permanent: permanent.toString() },
      }),
      invalidatesTags: (result, error, { userId }) => [
        { type: "User", id: userId },
        "UserList",
      ],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetClinicUsersQuery,
  useGetUserByIdQuery,
  useUpdateUserMutation,
  useApproveUserMutation,
  useDeleteUserMutation,
} = usersApi;
