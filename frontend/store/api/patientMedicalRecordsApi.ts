import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

interface MedicalRecord {
  recordId: string;
  patientId: string;
  clinicId: string;
  recordType: 'diagnosis' | 'lab_result' | 'imaging' | 'vaccination' | 'surgery' | 'other';
  title: string;
  description: string;
  date: string;
  attachments: Array<{
    fileName: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
  }>;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

interface MedicalRecordCreateData {
  patientId: string;
  recordType: 'diagnosis' | 'lab_result' | 'imaging' | 'vaccination' | 'surgery' | 'other';
  title: string;
  description?: string;
  date: string;
  attachments?: Array<{
    fileName: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
  }>;
  tags?: string[];
}

interface MedicalRecordUpdateData {
  title?: string;
  description?: string;
  date?: string;
  attachments?: Array<{
    fileName: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
  }>;
  tags?: string[];
}

interface MedicalRecordResponse {
  medicalRecord: MedicalRecord;
}

interface MedicalRecordListResponse {
  medicalRecords: MedicalRecord[];
  count: number;
}

interface MedicalRecordCreateResponse {
  message: string;
  medicalRecord: MedicalRecord;
}

interface MedicalRecordUpdateResponse {
  message: string;
  medicalRecord: MedicalRecord;
}

interface MedicalRecordDeleteResponse {
  message: string;
}

export const patientMedicalRecordsApi = createApi({
  reducerPath: "patientMedicalRecordsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }/patient-medical-records`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["MedicalRecord"],
  endpoints: (builder) => ({
    getPatientMedicalRecords: builder.query<MedicalRecordListResponse, string>({
      query: (patientId) => `/patient/${patientId}`,
      providesTags: (result, error, patientId) =>
        result
          ? [
              ...result.medicalRecords.map(({ recordId }) => ({ type: 'MedicalRecord' as const, id: recordId })),
              { type: 'MedicalRecord', id: `PATIENT_${patientId}` },
            ]
          : [{ type: 'MedicalRecord', id: `PATIENT_${patientId}` }],
    }),
    getMedicalRecordById: builder.query<MedicalRecordResponse, string>({
      query: (recordId) => `/${recordId}`,
      providesTags: (result, error, recordId) => [{ type: 'MedicalRecord', id: recordId }],
    }),
    createMedicalRecord: builder.mutation<MedicalRecordCreateResponse, MedicalRecordCreateData>({
      query: (data) => ({
        url: "/",
        method: "POST",
        body: data,
      }),
      invalidatesTags: (result, error, { patientId }) => [
        { type: 'MedicalRecord', id: `PATIENT_${patientId}` },
      ],
      async onQueryStarted(data, { dispatch, queryFulfilled }) {
        try {
          const { data: result } = await queryFulfilled;
          // Update the cache with the new record
          dispatch(
            patientMedicalRecordsApi.util.updateQueryData(
              'getPatientMedicalRecords',
              data.patientId,
              (draft) => {
                draft.medicalRecords.unshift(result.medicalRecord);
                draft.count += 1;
              }
            )
          );
        } catch (error) {
          // Error handled by the mutation
        }
      },
    }),
    updateMedicalRecord: builder.mutation<
      MedicalRecordUpdateResponse,
      { recordId: string; data: MedicalRecordUpdateData }
    >({
      query: ({ recordId, data }) => ({
        url: `/${recordId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { recordId }) => [
        { type: 'MedicalRecord', id: recordId },
      ],
      async onQueryStarted({ recordId, data }, { dispatch, queryFulfilled }) {
        try {
          const { data: result } = await queryFulfilled;
          
          // Update single record cache
          dispatch(
            patientMedicalRecordsApi.util.updateQueryData(
              'getMedicalRecordById',
              recordId,
              (draft) => {
                Object.assign(draft.medicalRecord, result.medicalRecord);
              }
            )
          );

          // Update list cache
          dispatch(
            patientMedicalRecordsApi.util.updateQueryData(
              'getPatientMedicalRecords',
              result.medicalRecord.patientId,
              (draft) => {
                const index = draft.medicalRecords.findIndex(r => r.recordId === recordId);
                if (index !== -1) {
                  draft.medicalRecords[index] = result.medicalRecord;
                }
              }
            )
          );
        } catch (error) {
          // Error handled by the mutation
        }
      },
    }),
    deleteMedicalRecord: builder.mutation<MedicalRecordDeleteResponse, { recordId: string; patientId: string }>({
      query: ({ recordId }) => ({
        url: `/${recordId}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, { recordId, patientId }) => [
        { type: 'MedicalRecord', id: recordId },
        { type: 'MedicalRecord', id: `PATIENT_${patientId}` },
      ],
      async onQueryStarted({ recordId, patientId }, { dispatch, queryFulfilled }) {
        // Optimistic update: Remove record from cache
        const patchResult = dispatch(
          patientMedicalRecordsApi.util.updateQueryData(
            'getPatientMedicalRecords',
            patientId,
            (draft) => {
              draft.medicalRecords = draft.medicalRecords.filter(
                record => record.recordId !== recordId
              );
              draft.count = Math.max(0, draft.count - 1);
            }
          )
        );

        try {
          await queryFulfilled;
          // Success - optimistic update was correct
        } catch (error) {
          // Rollback optimistic update on error
          patchResult.undo();
        }
      },
    }),
  }),
});

export const {
  useGetPatientMedicalRecordsQuery,
  useGetMedicalRecordByIdQuery,
  useCreateMedicalRecordMutation,
  useUpdateMedicalRecordMutation,
  useDeleteMedicalRecordMutation,
} = patientMedicalRecordsApi;