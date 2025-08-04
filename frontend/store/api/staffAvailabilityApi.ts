import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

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

interface GetSelectedStaffOverviewParams {
  staffId: string;
  date: string;
}

export interface SelectedStaffOverviewResponse {
  date: string;
  staffOverview: StaffDailyOverview;
  totalAppointments: number;
}

export interface HourlySlot {
  hour: string;
  isAvailable: boolean;
  isBooked: boolean;
  isPartiallyBooked?: boolean;
  totalBookedMinutes?: number;
  availableMinutes?: number;
  appointments?: {
    appointmentId: string;
    patientId: string;
    type: string;
    duration: number;
    status: string;
    startTime: string;
  }[];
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
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the staff-availability path
    if (typeof args === 'string') {
      args = { url: `/staff-availability${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/staff-availability${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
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
      // Optimistic update
      async onQueryStarted(data, { dispatch, queryFulfilled }) {
        // Optimistically update the daily overview
        const patchResult = dispatch(
          staffAvailabilityApi.util.updateQueryData(
            'getDailyOverview',
            { clinicId: data.clinicId, date: data.date },
            (draft) => {
              // Find the staff member and update their availability
              const staffMember = draft.staffOverview.find(s => s.staffId === data.staffId);
              if (staffMember) {
                staffMember.hasAvailabilitySet = true;
                staffMember.timeSlots = data.timeSlots;
                staffMember.lastUpdated = new Date().toISOString();
                draft.totalWithAvailability += staffMember.hasAvailabilitySet ? 0 : 1;
              }
            }
          )
        );

        // Also update the staff availability query
        const patchResult2 = dispatch(
          staffAvailabilityApi.util.updateQueryData(
            'getStaffAvailability',
            { staffId: data.staffId, date: data.date },
            (draft) => {
              const newAvailability: StaffAvailability = {
                availabilityId: `temp-${Date.now()}`, // Temporary ID
                staffId: data.staffId,
                clinicId: data.clinicId,
                date: data.date,
                timeSlots: data.timeSlots,
                notes: data.notes || '',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                createdBy: 'current-user',
                updatedBy: 'current-user'
              };
              draft.availability.push(newAvailability);
              draft.count += 1;
            }
          )
        );

        try {
          const result = await queryFulfilled;
          // Update with real data from server
          dispatch(
            staffAvailabilityApi.util.updateQueryData(
              'getStaffAvailability',
              { staffId: data.staffId, date: data.date },
              (draft) => {
                const tempIndex = draft.availability.findIndex(
                  a => a.availabilityId.startsWith('temp-')
                );
                if (tempIndex >= 0) {
                  draft.availability[tempIndex] = result.data.availability;
                }
              }
            )
          );
        } catch {
          // Revert optimistic updates on error
          patchResult.undo();
          patchResult2.undo();
        }
      },
      invalidatesTags: ["AvailableSlots"], // Still invalidate available slots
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

    getSelectedStaffOverview: builder.query<
      SelectedStaffOverviewResponse,
      GetSelectedStaffOverviewParams
    >({
      query: (params) => ({
        url: "/selected-staff-overview",
        params,
      }),
      providesTags: ["StaffAvailability", "AvailableSlots"],
    }),

    deleteStaffAvailability: builder.mutation<
      { message: string }, 
      { availabilityId: string; staffId: string; date: string; clinicId: string }
    >({
      query: ({ availabilityId }) => ({
        url: `/${availabilityId}`,
        method: "DELETE",
      }),
      // Optimistic update for delete
      async onQueryStarted({ availabilityId, staffId, date, clinicId }, { dispatch, queryFulfilled }) {
        // Optimistically remove from daily overview
        const patchResult = dispatch(
          staffAvailabilityApi.util.updateQueryData(
            'getDailyOverview',
            { clinicId, date },
            (draft) => {
              const staffMember = draft.staffOverview.find(s => s.staffId === staffId);
              if (staffMember && staffMember.hasAvailabilitySet) {
                staffMember.hasAvailabilitySet = false;
                staffMember.timeSlots = [];
                staffMember.lastUpdated = null;
                draft.totalWithAvailability = Math.max(0, draft.totalWithAvailability - 1);
              }
            }
          )
        );

        // Optimistically remove from staff availability query
        const patchResult2 = dispatch(
          staffAvailabilityApi.util.updateQueryData(
            'getStaffAvailability',
            { staffId, date },
            (draft) => {
              const index = draft.availability.findIndex(a => a.availabilityId === availabilityId);
              if (index >= 0) {
                draft.availability.splice(index, 1);
                draft.count = Math.max(0, draft.count - 1);
              }
            }
          )
        );

        try {
          await queryFulfilled;
        } catch {
          // Revert optimistic updates on error
          patchResult.undo();
          patchResult2.undo();
        }
      },
      invalidatesTags: ["AvailableSlots"],
    }),
  }),
});

export const {
  useGetStaffAvailabilityQuery,
  useCreateStaffAvailabilityMutation,
  useGetAvailableSlotsQuery,
  useGetDailyOverviewQuery,
  useGetSelectedStaffOverviewQuery,
  useDeleteStaffAvailabilityMutation,
} = staffAvailabilityApi;
