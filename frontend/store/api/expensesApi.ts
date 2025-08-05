import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface Expense {
  expenseId: string;
  clinicId: string;
  date: string;
  vendor: string;
  category: string;
  totalAmount: number;
  taxPercentage: number;
  notes: string;
  expenseType: 'general' | 'product';
  productId?: string;
  unitCost?: number;
  quantity?: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface ExpenseCategory {
  value: string;
  label: string;
}

export interface TaxRate {
  value: number;
  label: string;
}

export interface GetExpensesParams {
  clinicId?: string;
  search?: string;
  category?: string;
  vendor?: string;
  limit?: number;
  page?: number;
  sortBy?: 'date' | 'totalAmount' | 'vendor' | 'category';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateExpenseRequest {
  date: string;
  vendor: string;
  category: string;
  totalAmount: number;
  taxPercentage?: number;
  notes?: string;
  expenseType: 'general' | 'product';
  productId?: string;
  unitCost?: number;
  quantity?: number;
}

export interface UpdateExpenseRequest {
  date?: string;
  vendor?: string;
  category?: string;
  totalAmount?: number;
  taxPercentage?: number;
  notes?: string;
}

export const expensesApi = createApi({
  reducerPath: "expensesApi",
  baseQuery: (args, api, extraOptions) => {
    // Modify the URL to include the expenses path
    if (typeof args === 'string') {
      args = { url: `/expenses${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/expenses${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["Expense", "ExpenseCategory", "TaxRate"],
  endpoints: (builder) => ({
    getExpenses: builder.query<{ expenses: Expense[]; pagination: { currentPage: number; totalPages: number; totalItems: number; itemsPerPage: number; hasNextPage: boolean; hasPreviousPage: boolean; } }, GetExpensesParams>({
      query: (params) => ({
        url: "/",
        params,
      }),
      providesTags: ["Expense"],
    }),
    getExpense: builder.query<{ expense: Expense }, string>({
      query: (expenseId) => `/${expenseId}`,
      providesTags: (result, error, expenseId) => [{ type: "Expense", id: expenseId }],
    }),
    createExpense: builder.mutation<{ message: string; expense: Expense }, CreateExpenseRequest>({
      query: (body) => ({
        url: "/",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Expense"],
    }),
    updateExpense: builder.mutation<{ message: string; expense: Expense }, { expenseId: string; body: UpdateExpenseRequest }>({
      query: ({ expenseId, body }) => ({
        url: `/${expenseId}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error, { expenseId }) => ["Expense", { type: "Expense", id: expenseId }],
    }),
    deleteExpense: builder.mutation<{ message: string }, string>({
      query: (expenseId) => ({
        url: `/${expenseId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Expense"],
    }),
    getExpenseCategories: builder.query<{ categories: ExpenseCategory[] }, void>({
      query: () => "/categories/list",
      providesTags: ["ExpenseCategory"],
    }),
    getTaxRates: builder.query<{ taxRates: TaxRate[] }, void>({
      query: () => "/tax-rates/list",
      providesTags: ["TaxRate"],
    }),
  }),
});

export const {
  useGetExpensesQuery,
  useGetExpenseQuery,
  useCreateExpenseMutation,
  useUpdateExpenseMutation,
  useDeleteExpenseMutation,
  useGetExpenseCategoriesQuery,
  useGetTaxRatesQuery,
} = expensesApi;
