import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

interface Patient {
  patientId: string;
  clinicId: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  phoneNumber: string;
  gender?: string;
  bloodType?: string;
  address: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  medicalHistory: string;
  allergies?: string;
  status: string;
  userId?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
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

interface PatientSearchParams {
  search?: string;
  clinicId?: string;
  sortBy?: "status" | "createdAt" | "firstName" | "lastName";
  sortOrder?: "asc" | "desc";
  limit?: number;
  page?: number;
}

interface PatientCreateData {
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: "male" | "female" | "other";
  bloodType?: string;
  address?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  medicalHistory?: string;
  allergies?: string;
  clinicId?: string;
  generateCredentials?: boolean;
}

interface PatientUpdateData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: "male" | "female" | "other";
  bloodType?: string;
  address?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  medicalHistory?: string;
  allergies?: string;
  status?: "active" | "inactive";
}

interface PatientResponse {
  patient: Patient;
}

interface PatientListResponse {
  patients: Patient[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface PatientCreateResponse {
  message: string;
  patient: Patient;
  credentials?: {
    username: string;
    password: string;
  };
}

interface PatientUpdateResponse {
  message: string;
  patient: Patient;
}

interface PatientDeleteResponse {
  message: string;
}

export const patientsApi = createApi({
  reducerPath: "patientsApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the patients path
    if (typeof args === 'string') {
      args = { url: `/patients${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/patients${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["Patient", "PatientList", "PatientSearch"],
  endpoints: (builder) => ({
    getPatients: builder.query<PatientListResponse, PatientSearchParams | void>(
      {
        query: (params) => ({
          url: "/",
          params: params || {},
        }),
        providesTags: (result, error, params) => {
          const tags: Array<{ type: "Patient" | "PatientList" | "PatientSearch"; id?: string }> = [
            { type: "PatientList" as const }
          ];
          if (params?.clinicId) {
            tags.push({ type: "PatientList" as const, id: params.clinicId });
          }
          if (params?.search) {
            tags.push({ type: "PatientSearch" as const });
            tags.push({ type: "PatientSearch" as const, id: params.search });
          }
          return [...tags, ...((result?.patients ?? []).map((patient) => ({ type: "Patient" as const, id: patient.patientId })))];
        },
        keepUnusedDataFor: 300, // 5 minutes cache for patients
        refetchOnMountOrArgChange: 300,
      }
    ),
    getPatientById: builder.query<PatientResponse, string>({
      query: (patientId) => `/${patientId}`,
      providesTags: ["Patient"],
    }),
    createPatient: builder.mutation<PatientCreateResponse, PatientCreateData>({
      query: (data) => ({
        url: "/",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Patient", "PatientList", "PatientSearch"],
      async onQueryStarted(data, { dispatch, queryFulfilled }) {
        // Optimistic update: Add patient to cache immediately
        const optimisticPatient: Patient = {
          patientId: `temp-${Date.now()}`,
          clinicId: data.clinicId || '',
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email || '',
          dateOfBirth: data.dateOfBirth || '',
          phoneNumber: data.phoneNumber || '',
          gender: data.gender,
          address: data.address || '',
          emergencyContact: data.emergencyContact,
          emergencyPhone: data.emergencyPhone,
          medicalHistory: data.medicalHistory || '',
          allergies: data.allergies,
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: 'current-user'
        };

        const patchResult = dispatch(
          patientsApi.util.updateQueryData(
            'getPatients',
            { clinicId: data.clinicId },
            (draft) => {
              draft.patients.unshift(optimisticPatient);
              draft.count += 1;
            }
          )
        );

        try {
          const { data: result } = await queryFulfilled;
          // Update with real data from server
          dispatch(
            patientsApi.util.updateQueryData(
              'getPatients',
              { clinicId: data.clinicId },
              (draft) => {
                const index = draft.patients.findIndex(
                  patient => patient.patientId === optimisticPatient.patientId
                );
                if (index !== -1) {
                  draft.patients[index] = result.patient;
                }
              }
            )
          );
        } catch (error) {
          // Rollback optimistic update on error
          patchResult.undo();
        }
      },
    }),
    updatePatient: builder.mutation<
      PatientUpdateResponse,
      { patientId: string; data: PatientUpdateData }
    >({
      query: ({ patientId, data }) => ({
        url: `/${patientId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Patient", "PatientList", "PatientSearch"],
      async onQueryStarted({ patientId, data }, { dispatch, queryFulfilled }) {
        // Optimistic update: Update patient in all relevant queries
        const patches: any[] = [];
        
        // Update in getPatients query
        patches.push(
          dispatch(
            patientsApi.util.updateQueryData(
              'getPatients',
              {},
              (draft) => {
                const patient = draft.patients.find(
                  p => p.patientId === patientId
                );
                if (patient) {
                  Object.assign(patient, data, {
                    updatedAt: new Date().toISOString()
                  });
                }
              }
            )
          )
        );

        // Update in getPatientById query
        patches.push(
          dispatch(
            patientsApi.util.updateQueryData(
              'getPatientById',
              patientId,
              (draft) => {
                Object.assign(draft.patient, data, {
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
            patientsApi.util.updateQueryData(
              'getPatients',
              {},
              (draft) => {
                const patient = draft.patients.find(
                  p => p.patientId === patientId
                );
                if (patient) {
                  Object.assign(patient, result.patient);
                }
              }
            )
          );

          dispatch(
            patientsApi.util.updateQueryData(
              'getPatientById',
              patientId,
              (draft) => {
                Object.assign(draft.patient, result.patient);
              }
            )
          );
        } catch (error) {
          // Rollback all optimistic updates on error
          patches.forEach(patch => patch.undo());
        }
      },
    }),
    deletePatient: builder.mutation<PatientDeleteResponse, { patientId: string; clinicId: string }>({
      query: ({ patientId }) => ({
        url: `/${patientId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Patient", "PatientList", "PatientSearch"],
      async onQueryStarted({ patientId, clinicId }, { dispatch, queryFulfilled }) {
        // Optimistic update: Remove patient from cache
        const patchResult = dispatch(
          patientsApi.util.updateQueryData(
            'getPatients',
            { clinicId },
            (draft) => {
              draft.patients = draft.patients.filter(
                patient => patient.patientId !== patientId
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
  useGetPatientsQuery,
  useGetPatientByIdQuery,
  useCreatePatientMutation,
  useUpdatePatientMutation,
  useDeletePatientMutation,
} = patientsApi;
