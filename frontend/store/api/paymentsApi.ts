import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

interface Payment {
  paymentId: string;
  invoiceId: string;
  clinicId: string;
  amount: number;
  method: "cash" | "card" | "insurance" | "check";
  status: "pending" | "completed" | "failed" | "refunded";
  transactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export const paymentsApi = createApi({
  reducerPath: "paymentsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }/payments`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Payment"],
  endpoints: (builder) => ({
    getPayments: builder.query<{ payments: Payment[] }, { clinicId?: string }>({
      query: (params) => ({
        url: "/",
        params,
      }),
      providesTags: ["Payment"],
    }),
  }),
});

export const { useGetPaymentsQuery } = paymentsApi;
