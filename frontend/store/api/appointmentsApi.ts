import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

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
  diagnosis?: string;
  medications?: string;
  followUpRequired?: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  firstName?: string;
  lastNameName?: string;
}

interface CreateAppointmentRequest {
  patientId: string;
  staffId: string;
  clinicId: string;
  appointmentDate: string;
  duration: number;
  type: "consultation" | "checkup" | "procedure" | "follow-up";
  notes?: string;
  firstName?: string;
  lastName?: string;
}

interface GetAppointmentsParams {
  clinicId?: string;
  patientId?: string;
  staffId?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  firstName?: string;
  lastName?: string;
}

export const appointmentsApi = createApi({
  reducerPath: "appointmentsApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the appointments path
    if (typeof args === "string") {
      args = { url: `/appointments${args}` };
    } else if (args && typeof args === "object" && "url" in args) {
      args = { ...args, url: `/appointments${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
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
      async onQueryStarted(data, { dispatch, queryFulfilled }) {
        // Optimistic update: Add appointment to cache immediately
        const optimisticAppointment: Appointment = {
          appointmentId: `temp-${Date.now()}`,
          patientId: data.patientId,
          staffId: data.staffId,
          clinicId: data.clinicId,
          appointmentDate: data.appointmentDate,
          duration: data.duration,
          type: data.type,
          status: "scheduled",
          notes: data.notes || "",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: "current-user",
          firstName: data?.firstName ?? "",
          lastNameName: data?.lastName ?? "",
        };

        const patchResult = dispatch(
          appointmentsApi.util.updateQueryData(
            "getAppointments",
            { clinicId: data.clinicId },
            (draft) => {
              draft.appointments.unshift(optimisticAppointment);
              draft.count += 1;
            }
          )
        );

        try {
          const { data: result } = await queryFulfilled;
          // Update with real data from server
          dispatch(
            appointmentsApi.util.updateQueryData(
              "getAppointments",
              { clinicId: data.clinicId },
              (draft) => {
                const index = draft.appointments.findIndex(
                  (app) =>
                    app.appointmentId === optimisticAppointment.appointmentId
                );
                if (index !== -1) {
                  draft.appointments[index] = result.appointment;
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
      async onQueryStarted(
        { appointmentId, data },
        { dispatch, queryFulfilled, getState }
      ) {
        // Optimistic update: Update appointment in all relevant queries
        const patches: any[] = [];

        // Get all cached queries for getAppointments
        const state = getState() as any;
        const appointmentsApiState = state.appointmentsApi;
        
        // Update all cached getAppointments queries
        Object.keys(appointmentsApiState.queries).forEach((queryKey) => {
          const query = appointmentsApiState.queries[queryKey];
          if (query?.endpointName === 'getAppointments' && query?.data) {
            const queryArgs = query.originalArgs || {};
            
            patches.push(
              dispatch(
                appointmentsApi.util.updateQueryData(
                  "getAppointments",
                  queryArgs,
                  (draft) => {
                    const appointment = draft.appointments.find(
                      (app) => app.appointmentId === appointmentId
                    );
                    if (appointment) {
                      Object.assign(appointment, data, {
                        updatedAt: new Date().toISOString(),
                      });
                    }
                  }
                )
              )
            );
          }
        });

        try {
          const { data: result } = await queryFulfilled;
          // Update with real data from server in all cached queries
          Object.keys(appointmentsApiState.queries).forEach((queryKey) => {
            const query = appointmentsApiState.queries[queryKey];
            if (query?.endpointName === 'getAppointments' && query?.data) {
              const queryArgs = query.originalArgs || {};
              
              dispatch(
                appointmentsApi.util.updateQueryData(
                  "getAppointments",
                  queryArgs,
                  (draft) => {
                    const appointment = draft.appointments.find(
                      (app) => app.appointmentId === appointmentId
                    );
                    if (appointment) {
                      Object.assign(appointment, result.appointment);
                    }
                  }
                )
              );
            }
          });
        } catch (error) {
          // Rollback all optimistic updates on error
          patches.forEach((patch) => patch.undo());
        }
      },
    }),

    deleteAppointment: builder.mutation<
      { message: string },
      { appointmentId: string; clinicId: string }
    >({
      query: ({ appointmentId }) => ({
        url: `/${appointmentId}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, { appointmentId }) => [
        { type: "Appointment", id: appointmentId },
        "AppointmentList",
      ],
      async onQueryStarted(
        { appointmentId, clinicId },
        { dispatch, queryFulfilled }
      ) {
        // Optimistic update: Remove appointment from cache
        const patchResult = dispatch(
          appointmentsApi.util.updateQueryData(
            "getAppointments",
            { clinicId },
            (draft) => {
              draft.appointments = draft.appointments.filter(
                (app) => app.appointmentId !== appointmentId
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
  useGetAppointmentsQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useDeleteAppointmentMutation,
} = appointmentsApi;
