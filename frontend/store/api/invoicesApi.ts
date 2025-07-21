import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  invoiceId: string;
  invoiceNumber: string;
  clinicId: string;
  patientId: string;
  patientName: string;
  items: InvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxName: string;
  taxAmount: number;
  total: number;
  country: string;
  status: 'pending' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  issueDate: string;
  dueDate: string;
  sentDate?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface Country {
  code: string;
  name: string;
  taxName: string;
  taxRate: number;
}

export interface InvoiceFilters {
  search?: string;
  sortBy?: 'createdAt' | 'amount' | 'patientName';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface InvoiceResponse {
  invoices: Invoice[];
  count: number;
  hasMore: boolean;
}

export interface CreateInvoiceRequest {
  patientId: string;
  patientName: string;
  items: InvoiceItem[];
  country: string;
  dueDate: string;
  notes?: string;
}

export interface UpdateInvoiceRequest {
  patientName?: string;
  items?: InvoiceItem[];
  country?: string;
  dueDate?: string;
  status?: 'pending' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  notes?: string;
}

export const invoicesApi = createApi({
  reducerPath: "invoicesApi",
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
  tagTypes: ["Invoice", "TaxRates"],
  endpoints: (builder) => ({
    // Get invoices with filters
    getInvoices: builder.query<InvoiceResponse, { clinicId?: string } & InvoiceFilters>({
      query: ({ clinicId, ...filters }) => ({
        url: "/invoices",
        params: {
          ...(clinicId && { clinicId }),
          ...filters,
        },
      }),
      providesTags: ["Invoice"],
    }),

    // Get single invoice
    getInvoice: builder.query<{ invoice: Invoice }, string>({
      query: (invoiceId) => `/invoices/${invoiceId}`,
      providesTags: (_result, _error, invoiceId) => [
        { type: "Invoice", id: invoiceId },
      ],
    }),

    // Create invoice
    createInvoice: builder.mutation<
      { message: string; invoice: Invoice },
      CreateInvoiceRequest
    >({
      query: (data) => ({
        url: "/invoices",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Invoice"],
    }),

    // Update invoice
    updateInvoice: builder.mutation<
      { message: string; invoice: Invoice },
      { invoiceId: string; data: UpdateInvoiceRequest }
    >({
      query: ({ invoiceId, data }) => ({
        url: `/invoices/${invoiceId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { invoiceId }) => [
        "Invoice",
        { type: "Invoice", id: invoiceId },
      ],
    }),

    // Send invoice
    sendInvoice: builder.mutation<{ message: string }, string>({
      query: (invoiceId) => ({
        url: `/invoices/${invoiceId}/send`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, invoiceId) => [
        "Invoice",
        { type: "Invoice", id: invoiceId },
      ],
    }),

    // Delete invoice
    deleteInvoice: builder.mutation<{ message: string }, string>({
      query: (invoiceId) => ({
        url: `/invoices/${invoiceId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Invoice"],
    }),

    // Get tax rates
    getTaxRates: builder.query<{ countries: Country[] }, void>({
      query: () => "/invoices/tax/rates",
      providesTags: ["TaxRates"],
    }),
  }),
});

export const {
  useGetInvoicesQuery,
  useGetInvoiceQuery,
  useCreateInvoiceMutation,
  useUpdateInvoiceMutation,
  useSendInvoiceMutation,
  useDeleteInvoiceMutation,
  useGetTaxRatesQuery,
} = invoicesApi;
