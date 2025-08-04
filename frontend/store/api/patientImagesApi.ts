import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

interface UploadPatientImageResponse {
  message: string;
  imageId: string;
  s3Key: string;
}

interface GetPatientImageResponse {
  signedUrl: string;
  s3Key: string;
}

export const patientImagesApi = createApi({
  reducerPath: "patientImagesApi",
  baseQuery: baseQueryWithRateLimit,
  tagTypes: ["PatientImage"],
  endpoints: (builder) => ({
    uploadPatientImage: builder.mutation<UploadPatientImageResponse, { patientId: string; file: File }>({
      query: ({ patientId, file }) => {
        const formData = new FormData();
        formData.append('profileImage', file);
        
        return {
          url: `/patient-images/upload/${patientId}`,
          method: 'POST',
          body: formData,
          // Remove Content-Type header to let browser set it with boundary for multipart/form-data
          headers: {}
        };
      },
      invalidatesTags: (result, error, { patientId }) => [
        { type: "PatientImage", id: patientId },
        "PatientImage"
      ],
    }),

    getPatientImage: builder.query<GetPatientImageResponse, string>({
      query: (patientId) => ({
        url: `/patient-images/${patientId}/image`,
        method: 'GET',
      }),
      providesTags: (result, error, patientId) => [
        { type: "PatientImage", id: patientId }
      ],
      // Cache for 10 minutes since signed URLs have expiration
      keepUnusedDataFor: 600,
    }),

    deletePatientImage: builder.mutation<{ message: string }, string>({
      query: (patientId) => ({
        url: `/patient-images/${patientId}/image`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, patientId) => [
        { type: "PatientImage", id: patientId },
        "PatientImage"
      ],
    }),
  }),
});

export const {
  useUploadPatientImageMutation,
  useGetPatientImageQuery,
  useDeletePatientImageMutation,
} = patientImagesApi;