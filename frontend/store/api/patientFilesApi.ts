import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface PatientFile {
  fileId: string;
  patientId: string;
  clinicId: string;
  originalName: string;
  filename: string;
  mimetype: string;
  size: number;
  category: 'general' | 'medical' | 'lab' | 'xray' | 'insurance' | 'consent' | 'other';
  description: string;
  s3Key: string;
  s3Url: string;
  isPrivate: boolean;
  tags?: string[];
  appointmentId?: string;
  caseId?: string;
  uploadedAt: string;
  uploadedBy: string;
  uploadedByName: string;
  lastDownloaded?: string;
  downloadCount: number;
}

export interface FileFilters {
  category?: string;
  mimetype?: string;
  search?: string;
  uploadedBy?: string;
  startDate?: string;
  endDate?: string;
  appointmentId?: string;
  caseId?: string;
  limit?: number;
  offset?: number;
}

export interface FileResponse {
  files: PatientFile[];
  count: number;
  hasMore: boolean;
}

export interface FileUploadRequest {
  patientId: string;
  file: File;
  category: 'general' | 'medical' | 'lab' | 'xray' | 'insurance' | 'consent' | 'other';
  description: string;
  isPrivate?: boolean;
  tags?: string[];
  appointmentId?: string;
  caseId?: string;
}

export interface UpdateFileRequest {
  category?: 'general' | 'medical' | 'lab' | 'xray' | 'insurance' | 'consent' | 'other';
  description?: string;
  isPrivate?: boolean;
  tags?: string[];
  appointmentId?: string;
  caseId?: string;
}

export interface FileDownloadResponse {
  downloadUrl: string;
  expiresIn: number;
}

export interface FileCategories {
  value: string;
  label: string;
  description?: string;
}

export const patientFilesApi = createApi({
  reducerPath: "patientFilesApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the patient-files path
    if (typeof args === 'string') {
      args = { url: `/patient-files${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/patient-files${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["PatientFile"],
  endpoints: (builder) => ({
    // Get files for a patient
    getPatientFiles: builder.query<FileResponse, { patientId: string } & FileFilters>({
      query: ({ patientId, ...filters }) => {
        // Filter out undefined values to prevent empty query parameters
        const cleanParams = Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value !== undefined && value !== null)
        );
        return {
          url: `/${patientId}`,
          params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
        };
      },
      providesTags: ["PatientFile"],
    }),

    // Get single file metadata
    getPatientFile: builder.query<{ file: PatientFile }, { patientId: string; fileId: string }>({
      query: ({ patientId, fileId }) => `/${patientId}/${fileId}`,
      providesTags: (_result, _error, { fileId }) => [
        { type: "PatientFile", id: fileId },
      ],
    }),

    // Upload file
    uploadPatientFile: builder.mutation<
      { message: string; file: PatientFile },
      FileUploadRequest
    >({
      query: ({ patientId, file, ...data }) => {
        const formData = new FormData();
        formData.append('file', file);
        Object.entries(data).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            if (Array.isArray(value)) {
              formData.append(key, JSON.stringify(value));
            } else {
              formData.append(key, String(value));
            }
          }
        });

        return {
          url: `/${patientId}/upload`,
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: ["PatientFile"],
    }),

    // Update file metadata
    updatePatientFile: builder.mutation<
      { message: string; file: PatientFile },
      { patientId: string; fileId: string; data: UpdateFileRequest }
    >({
      query: ({ patientId, fileId, data }) => ({
        url: `/${patientId}/${fileId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { fileId }) => [
        "PatientFile",
        { type: "PatientFile", id: fileId },
      ],
    }),

    // Get download URL
    downloadPatientFile: builder.mutation<
      FileDownloadResponse,
      { patientId: string; fileId: string }
    >({
      query: ({ patientId, fileId }) => ({
        url: `/${patientId}/download/${fileId}`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { fileId }) => [
        { type: "PatientFile", id: fileId },
      ],
    }),

    // Delete file
    deletePatientFile: builder.mutation<{ message: string }, { patientId: string; fileId: string }>({
      query: ({ patientId, fileId }) => ({
        url: `/${patientId}/${fileId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PatientFile"],
    }),

    // Get file categories
    getFileCategories: builder.query<{ categories: FileCategories[] }, void>({
      query: () => "/categories",
    }),

    // Get file statistics for a patient
    getPatientFileStats: builder.query<{
      totalFiles: number;
      totalSize: number;
      byCategory: Record<string, number>;
      byType: Record<string, number>;
    }, { patientId: string }>({
      query: ({ patientId }) => `/${patientId}/stats`,
      providesTags: ["PatientFile"],
    }),
  }),
});

export const {
  useGetPatientFilesQuery,
  useGetPatientFileQuery,
  useUploadPatientFileMutation,
  useUpdatePatientFileMutation,
  useDownloadPatientFileMutation,
  useDeletePatientFileMutation,
  useGetFileCategoriesQuery,
  useGetPatientFileStatsQuery,
} = patientFilesApi;