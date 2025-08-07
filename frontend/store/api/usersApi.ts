import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { User, updateUser } from "../slices/authSlice";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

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

interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  specialization?: string;
  currentPassword?: string;
  newPassword?: string;
}

export const usersApi = createApi({
  reducerPath: "usersApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the users path
    if (typeof args === 'string') {
      args = { url: `/users${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/users${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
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
      async onQueryStarted({ userId, data }, { dispatch, queryFulfilled, getState }) {
        // Optimistic update: Update user in all relevant queries
        const patches: any[] = [];
        
        // Update in getUsers query
        patches.push(
          dispatch(
            usersApi.util.updateQueryData(
              'getUsers',
              {},
              (draft) => {
                const user = draft.users.find(u => u.userId === userId);
                if (user) {
                  Object.assign(user, data, {
                    updatedAt: new Date().toISOString()
                  });
                }
              }
            )
          )
        );

        // Update in getClinicUsers query if user belongs to a clinic
        const state = getState() as RootState;
        const userClinicId = state.auth.user?.clinicId;
        if (userClinicId) {
          patches.push(
            dispatch(
              usersApi.util.updateQueryData(
                'getClinicUsers',
                { clinicId: userClinicId },
                (draft) => {
                  const user = draft.users.find(u => u.userId === userId);
                  if (user) {
                    Object.assign(user, data, {
                      updatedAt: new Date().toISOString()
                    });
                  }
                }
              )
            )
          );
        }

        // Update in getUserById query
        patches.push(
          dispatch(
            usersApi.util.updateQueryData(
              'getUserById',
              userId,
              (draft) => {
                Object.assign(draft.user, data, {
                  updatedAt: new Date().toISOString()
                });
              }
            )
          )
        );

        try {
          const { data: result } = await queryFulfilled;
          // Update with real data from server
          dispatch(
            usersApi.util.updateQueryData(
              'getUsers',
              {},
              (draft) => {
                const user = draft.users.find(u => u.userId === userId);
                if (user) {
                  Object.assign(user, result.user);
                }
              }
            )
          );

          dispatch(
            usersApi.util.updateQueryData(
              'getUserById',
              userId,
              (draft) => {
                Object.assign(draft.user, result.user);
              }
            )
          );
        } catch (error) {
          // Rollback all optimistic updates on error
          patches.forEach(patch => patch.undo());
        }
      },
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
      async onQueryStarted({ userId, action }, { dispatch, queryFulfilled, getState }) {
        // Optimistic update: Update user status immediately
        const optimisticStatus = action === 'approve' ? 'active' : 'inactive';
        const patches: any[] = [];
        
        // Update in getUsers query
        patches.push(
          dispatch(
            usersApi.util.updateQueryData(
              'getUsers',
              {},
              (draft) => {
                const user = draft.users.find(u => u.userId === userId);
                if (user) {
                  user.status = optimisticStatus as 'active' | 'inactive' | 'pending' | 'suspended';
                  user.updatedAt = new Date().toISOString();
                }
              }
            )
          )
        );

        // Update in getClinicUsers query if user belongs to a clinic
        const state = getState() as RootState;
        const userClinicId = state.auth.user?.clinicId;
        if (userClinicId) {
          patches.push(
            dispatch(
              usersApi.util.updateQueryData(
                'getClinicUsers',
                { clinicId: userClinicId },
                (draft) => {
                  const user = draft.users.find(u => u.userId === userId);
                  if (user) {
                    user.status = optimisticStatus as 'active' | 'inactive' | 'pending' | 'suspended';
                    user.updatedAt = new Date().toISOString();
                  }
                }
              )
            )
          );
        }

        // Update in getUserById query
        patches.push(
          dispatch(
            usersApi.util.updateQueryData(
              'getUserById',
              userId,
              (draft) => {
                draft.user.status = optimisticStatus as 'active' | 'inactive' | 'pending' | 'suspended';
                draft.user.updatedAt = new Date().toISOString();
              }
            )
          )
        );

        try {
          const { data: result } = await queryFulfilled;
          // Update with real status from server
          dispatch(
            usersApi.util.updateQueryData(
              'getUsers',
              {},
              (draft) => {
                const user = draft.users.find(u => u.userId === userId);
                if (user) {
                  user.status = result.newStatus as 'active' | 'inactive' | 'pending' | 'suspended';
                }
              }
            )
          );
        } catch (error) {
          // Rollback all optimistic updates on error
          patches.forEach(patch => patch.undo());
        }
      },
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
      async onQueryStarted({ userId, permanent }, { dispatch, queryFulfilled, getState }) {
        // Optimistic update: Remove user from cache or mark as deleted
        const patches: any[] = [];
        
        if (permanent) {
          // Remove completely from cache
          patches.push(
            dispatch(
              usersApi.util.updateQueryData(
                'getUsers',
                {},
                (draft) => {
                  draft.users = draft.users.filter(u => u.userId !== userId);
                  draft.count = Math.max(0, draft.count - 1);
                }
              )
            )
          );

          // Update in getClinicUsers query if user belongs to a clinic
          const state = getState() as RootState;
          const userClinicId = state.auth.user?.clinicId;
          if (userClinicId) {
            patches.push(
              dispatch(
                usersApi.util.updateQueryData(
                  'getClinicUsers',
                  { clinicId: userClinicId },
                  (draft) => {
                    draft.users = draft.users.filter(u => u.userId !== userId);
                    draft.count = Math.max(0, draft.count - 1);
                  }
                )
              )
            );
          }
        } else {
          // Mark as deleted/inactive
          patches.push(
            dispatch(
              usersApi.util.updateQueryData(
                'getUsers',
                {},
                (draft) => {
                  const user = draft.users.find(u => u.userId === userId);
                  if (user) {
                    user.status = 'inactive';
                    user.updatedAt = new Date().toISOString();
                  }
                }
              )
            )
          );
        }

        try {
          await queryFulfilled;
          // Success - optimistic update was correct
        } catch (error) {
          // Rollback all optimistic updates on error
          patches.forEach(patch => patch.undo());
        }
      },
    }),

    // Update current user profile
    updateUserProfile: builder.mutation<
      { message: string; user: User },
      UpdateProfileRequest
    >({
      query: (data) => {
        // Get current user ID from state - this will be handled by the endpoint
        // We'll use a special endpoint pattern that gets the user ID from auth context
        return {
          url: "/me", // Use /me to indicate current user
          method: "PUT", 
          body: data,
        };
      },
      invalidatesTags: ["UserList"],
      async onQueryStarted(data, { dispatch, queryFulfilled, getState }) {
        try {
          const { data: result } = await queryFulfilled;
          // Update auth user state with new profile info
          const state = getState() as RootState;
          const currentUser = state.auth.user;
          
          if (currentUser && result.user) {
            // Update user in auth slice with the new profile data including image
            dispatch(updateUser(result.user));
          }
        } catch (error) {
          // Handle error
          console.error('Profile update failed:', error);
        }
      },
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
  useUpdateUserProfileMutation,
} = usersApi;
