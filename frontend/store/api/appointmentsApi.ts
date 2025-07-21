import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

interface Appointment {
  appointmentId: string;
  patientId: string;
  staffId: string;
  clinicId: string;
  appointmentDate: string;
  duration: number;
  type: "consultation" | "checkup" | "procedure" | "follow-up";
  status:
    | "scheduled"
    | "confirmed"
    | "in-progress"
    | "completed"
    | "cancelled"
    | "no-show";
  notes: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

interface CreateAppointmentRequest {
  patientId: string;
  staffId: string;
  clinicId: string;
  appointmentDate: string;
  duration: number;
  type: "consultation" | "checkup" | "procedure" | "follow-up";
  notes?: string;
}

interface GetAppointmentsParams {
  clinicId?: string;
  patientId?: string;
  staffId?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export const appointmentsApi = createApi({
  reducerPath: "appointmentsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4341/api"
    }/appointments`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Appointment", "AppointmentList"],
  endpoints: (builder) => ({
    getAppointments: builder.query<
      { appointments: Appointment[]; count: number },
      GetAppointmentsParams | void
    >({
      query: (params) => ({
        url: "/",
        params: params || {},
      }),
      providesTags: ["AppointmentList"],
    }),

    createAppointment: builder.mutation<
      { message: string; appointment: Appointment },
      CreateAppointmentRequest
    >({
      query: (data) => ({
        url: "/",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["AppointmentList"],
    }),

    updateAppointment: builder.mutation<
      { message: string; appointment: Appointment },
      { appointmentId: string; data: Partial<Appointment> }
    >({
      query: ({ appointmentId, data }) => ({
        url: `/${appointmentId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { appointmentId }) => [
        { type: "Appointment", id: appointmentId },
        "AppointmentList",
      ],
    }),
  }),
});

export const {
  useGetAppointmentsQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
} = appointmentsApi;
