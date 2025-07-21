import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

export interface TimeSlot {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface StaffAvailability {
  availabilityId: string;
  staffId: string;
  clinicId: string;
  date: string;
  timeSlots: TimeSlot[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface AvailableSlot {
  startTime: string;
  endTime: string;
  duration: number;
  date: string;
}

interface CreateStaffAvailabilityRequest {
  staffId: string;
  clinicId: string;
  date: string;
  timeSlots: TimeSlot[];
  notes?: string;
}

interface GetStaffAvailabilityParams {
  clinicId?: string;
  staffId?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
}

interface GetAvailableSlotsParams {
  staffId: string;
  date: string;
  duration?: number;
}

interface GetDailyOverviewParams {
  clinicId: string;
  date: string;
}

export interface HourlySlot {
  hour: string;
  isAvailable: boolean;
  isBooked: boolean;
  appointment?: {
    appointmentId: string;
    patientId: string;
    type: string;
    duration: number;
    status: string;
    startTime: string;
  } | null;
}

export interface StaffDailyOverview {
  staffId: string;
  staffName: string;
  email: string;
  specialization: string;
  hasAvailabilitySet: boolean;
  availabilityNotes: string;
  totalAppointments: number;
  hourlySchedule: HourlySlot[];
  timeSlots: TimeSlot[];
  lastUpdated: string | null;
}

export interface DailyOverviewResponse {
  date: string;
  clinicId: string;
  staffOverview: StaffDailyOverview[];
  totalStaff: number;
  totalWithAvailability: number;
  totalAppointments: number;
}

export const staffAvailabilityApi = createApi({
  reducerPath: "staffAvailabilityApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }/staff-availability`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["StaffAvailability", "AvailableSlots"],
  endpoints: (builder) => ({
    getStaffAvailability: builder.query<
      { availability: StaffAvailability[]; count: number },
      GetStaffAvailabilityParams | void
    >({
      query: (params) => ({
        url: "/",
        params: params || {},
      }),
      providesTags: ["StaffAvailability"],
    }),

    createStaffAvailability: builder.mutation<
      { message: string; availability: StaffAvailability },
      CreateStaffAvailabilityRequest
    >({
      query: (data) => ({
        url: "/",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["StaffAvailability", "AvailableSlots"],
    }),

    getAvailableSlots: builder.query<
      { availableSlots: AvailableSlot[] },
      GetAvailableSlotsParams
    >({
      query: (params) => ({
        url: "/available-slots",
        params,
      }),
      providesTags: ["AvailableSlots"],
    }),

    getDailyOverview: builder.query<
      DailyOverviewResponse,
      GetDailyOverviewParams
    >({
      query: (params) => ({
        url: "/daily-overview",
        params,
      }),
      providesTags: ["StaffAvailability", "AvailableSlots"],
    }),

    deleteStaffAvailability: builder.mutation<{ message: string }, string>({
      query: (availabilityId) => ({
        url: `/${availabilityId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["StaffAvailability", "AvailableSlots"],
    }),
  }),
});

export const {
  useGetStaffAvailabilityQuery,
  useCreateStaffAvailabilityMutation,
  useGetAvailableSlotsQuery,
  useGetDailyOverviewQuery,
  useDeleteStaffAvailabilityMutation,
} = staffAvailabilityApi;
