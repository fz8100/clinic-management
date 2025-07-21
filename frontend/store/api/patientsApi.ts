import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

interface Patient {
  patientId: string;
  clinicId: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  phone: string;
  address: string;
  medicalHistory: string;
  createdAt: string;
  updatedAt: string;
}

export const patientsApi = createApi({
  reducerPath: "patientsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4341/api"
    }/patients`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Patient", "PatientList"],
  endpoints: (builder) => ({
    getPatients: builder.query<{ patients: Patient[] }, { clinicId?: string }>({
      query: (params) => ({
        url: "/",
        params,
      }),
      providesTags: ["PatientList"],
    }),
  }),
});

export const { useGetPatientsQuery } = patientsApi;
