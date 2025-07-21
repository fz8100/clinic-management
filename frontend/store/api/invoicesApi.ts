import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

interface Invoice {
  invoiceId: string;
  clinicId: string;
  patientId: string;
  amount: number;
  status: "pending" | "paid" | "overdue" | "cancelled";
  dueDate: string;
  items: Array<{
    description: string;
    quantity: number;
    price: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

export const invoicesApi = createApi({
  reducerPath: "invoicesApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }/invoices`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Invoice"],
  endpoints: (builder) => ({
    getInvoices: builder.query<{ invoices: Invoice[] }, { clinicId?: string }>({
      query: (params) => ({
        url: "/",
        params,
      }),
      providesTags: ["Invoice"],
    }),
  }),
});

export const { useGetInvoicesQuery } = invoicesApi;
