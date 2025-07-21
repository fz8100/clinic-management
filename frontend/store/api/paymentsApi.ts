import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

export interface Payment {
  paymentId: string;
  clinicId: string;
  patientId: string;
  patientName: string;
  amount: number;
  paymentType: 'cash' | 'credit_card' | 'debit_card' | 'bank_transfer' | 'check' | 'insurance' | 'other';
  country: string;
  taxRate: number;
  taxName: string;
  taxAmount: number;
  totalAmount: number;
  invoiceId: string | null;
  description: string;
  referenceNumber: string;
  status: 'completed' | 'pending' | 'failed' | 'refunded' | 'deleted';
  paymentDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface PaymentType {
  value: string;
  label: string;
}

export interface Country {
  code: string;
  name: string;
  taxName: string;
  taxRate: number;
}

export interface PaymentFilters {
  search?: string;
  paymentType?: string;
  sortBy?: 'createdAt' | 'amount' | 'patientName';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface PaymentResponse {
  payments: Payment[];
  count: number;
  hasMore: boolean;
}

export interface CreatePaymentRequest {
  patientId: string;
  patientName: string;
  amount: number;
  paymentType: string;
  country: string;
  invoiceId?: string;
  description?: string;
  referenceNumber?: string;
  notes?: string;
}

export interface UpdatePaymentRequest {
  patientName?: string;
  amount?: number;
  paymentType?: string;
  country?: string;
  description?: string;
  referenceNumber?: string;
  status?: 'completed' | 'pending' | 'failed' | 'refunded';
  notes?: string;
}

export const paymentsApi = createApi({
  reducerPath: "paymentsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Payment", "PaymentTypes", "TaxRates"],
  endpoints: (builder) => ({
    // Get payments with filters
    getPayments: builder.query<PaymentResponse, { clinicId?: string } & PaymentFilters>({
      query: ({ clinicId, ...filters }) => ({
        url: "/payments",
        params: {
          ...(clinicId && { clinicId }),
          ...filters,
        },
      }),
      providesTags: ["Payment"],
    }),

    // Get single payment
    getPayment: builder.query<{ payment: Payment }, string>({
      query: (paymentId) => `/payments/${paymentId}`,
      providesTags: (_result, _error, paymentId) => [
        { type: "Payment", id: paymentId },
      ],
    }),

    // Create payment
    createPayment: builder.mutation<
      { message: string; payment: Payment },
      CreatePaymentRequest
    >({
      query: (data) => ({
        url: "/payments",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Payment"],
    }),

    // Update payment
    updatePayment: builder.mutation<
      { message: string; payment: Payment },
      { paymentId: string; data: UpdatePaymentRequest }
    >({
      query: ({ paymentId, data }) => ({
        url: `/payments/${paymentId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { paymentId }) => [
        "Payment",
        { type: "Payment", id: paymentId },
      ],
    }),

    // Delete payment
    deletePayment: builder.mutation<{ message: string }, string>({
      query: (paymentId) => ({
        url: `/payments/${paymentId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Payment"],
    }),

    // Get payment types
    getPaymentTypes: builder.query<{ paymentTypes: PaymentType[] }, void>({
      query: () => "/payments/types/list",
      providesTags: ["PaymentTypes"],
    }),

    // Get tax rates
    getPaymentTaxRates: builder.query<{ countries: Country[] }, void>({
      query: () => "/payments/tax/rates",
      providesTags: ["TaxRates"],
    }),
  }),
});

export const {
  useGetPaymentsQuery,
  useGetPaymentQuery,
  useCreatePaymentMutation,
  useUpdatePaymentMutation,
  useDeletePaymentMutation,
  useGetPaymentTypesQuery,
  useGetPaymentTaxRatesQuery,
} = paymentsApi;
