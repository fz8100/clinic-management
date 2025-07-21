import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

interface Patient {
  patientId: string;
  clinicId: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  phoneNumber: string;
  gender?: string;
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
}

interface PatientSearchParams {
  search?: string;
  clinicId?: string;
  limit?: number;
}

interface PatientCreateData {
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: "male" | "female" | "other";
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
  count: number;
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
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }/patients`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Patient"],
  endpoints: (builder) => ({
    getPatients: builder.query<PatientListResponse, PatientSearchParams | void>(
      {
        query: (params) => ({
          url: "/",
          params: params || {},
        }),
        providesTags: ["Patient"],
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
      invalidatesTags: ["Patient"],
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
      invalidatesTags: ["Patient"],
    }),
    deletePatient: builder.mutation<PatientDeleteResponse, string>({
      query: (patientId) => ({
        url: `/${patientId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Patient"],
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
