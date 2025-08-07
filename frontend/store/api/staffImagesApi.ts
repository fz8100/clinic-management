import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

interface UploadStaffImageResponse {
  message: string;
  imageId: string;
  s3Key: string;
}

interface GetStaffImageResponse {
  imageUrl: string; // Backend returns imageUrl (signed URL)
  s3Key: string;
  expiresAt: string; // When the signed URL expires
}

export const staffImagesApi = createApi({
  reducerPath: "staffImagesApi",
  baseQuery: baseQueryWithRateLimit,
  tagTypes: ["StaffImage"],
  endpoints: (builder) => ({
    uploadStaffImage: builder.mutation<UploadStaffImageResponse, { userId: string; file: File }>({
      query: ({ userId, file }) => {
        const formData = new FormData();
        formData.append('profileImage', file);
        
        return {
          url: `/staff-images/upload/${userId}`,
          method: 'POST',
          body: formData,
          // Remove Content-Type header to let browser set it with boundary for multipart/form-data
          headers: {}
        };
      },
      invalidatesTags: (result, error, { userId }) => [
        { type: "StaffImage", id: userId },
        "StaffImage"
      ],
    }),

    getStaffImage: builder.query<GetStaffImageResponse, string>({
      query: (userId) => ({
        url: `/staff-images/${userId}/image`,
        method: 'GET',
      }),
      providesTags: (result, error, userId) => [
        { type: "StaffImage", id: userId }
      ],
      // Cache for 10 minutes since signed URLs have expiration
      keepUnusedDataFor: 600,
    }),

    deleteStaffImage: builder.mutation<{ message: string }, string>({
      query: (userId) => ({
        url: `/staff-images/${userId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, userId) => [
        { type: "StaffImage", id: userId },
        "StaffImage"
      ],
    }),
  }),
});

export const {
  useUploadStaffImageMutation,
  useGetStaffImageQuery,
  useDeleteStaffImageMutation,
} = staffImagesApi;