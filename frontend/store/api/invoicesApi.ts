import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Patient {
  patientId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
}

export interface Clinic {
  clinicId: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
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
  totalAmount?: number; // Alternative naming
  country: string;
  status: "pending" | "sent" | "paid" | "overdue" | "cancelled";
  issueDate: string;
  dueDate: string;
  sentDate?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  // Enhanced properties that may be populated by backend
  patient?: Patient;
  clinic?: Clinic;
}

export interface Country {
  code: string;
  name: string;
  taxName: string;
  taxRate: number;
}

export interface InvoiceFilters {
  search?: string;
  sortBy?: "overdue" | "createdAt" | "totalAmount" | "patientName";
  sortOrder?: "asc" | "desc";
  limit?: number;
  page?: number;
}

export interface InvoiceResponse {
  invoices: Invoice[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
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
  status?: "pending" | "sent" | "paid" | "overdue" | "cancelled";
  notes?: string;
}

export const invoicesApi = createApi({
  reducerPath: "invoicesApi",
  baseQuery: baseQueryWithRateLimit,
  tagTypes: ["Invoice", "TaxRates"],
  endpoints: (builder) => ({
    // Get invoices with filters
    getInvoices: builder.query<
      InvoiceResponse,
      { clinicId?: string } & InvoiceFilters
    >({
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

    // Generate PDF for invoice
    generateInvoicePDF: builder.query<Blob, string>({
      query: (invoiceId) => ({
        url: `/invoices/${invoiceId}/pdf`,
        responseHandler: (response) => response.blob(),
      }),
      providesTags: (_result, _error, invoiceId) => [
        { type: "Invoice", id: invoiceId },
      ],
    }),

    // Send invoice via email
    sendInvoiceEmail: builder.mutation<
      { message: string; recipient: string; invoiceId: string },
      { 
        invoiceId: string; 
        recipientEmail?: string; 
        subject?: string; 
        message?: string; 
      }
    >({
      query: ({ invoiceId, ...data }) => ({
        url: `/invoices/${invoiceId}/send-email`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { invoiceId }) => [
        { type: "Invoice", id: invoiceId },
        "Invoice",
      ],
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
  useGenerateInvoicePDFQuery,
  useSendInvoiceEmailMutation,
} = invoicesApi;
