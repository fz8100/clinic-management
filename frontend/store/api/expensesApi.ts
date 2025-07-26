import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

interface Expense {
  expenseId: string;
  clinicId: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  vendor: string;
  receipt?: string;
  createdAt: string;
  updatedAt: string;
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
  tagTypes: ["Expense"],
  endpoints: (builder) => ({
    getExpenses: builder.query<{ expenses: Expense[] }, { clinicId?: string }>({
      query: (params) => ({
        url: "/",
        params,
      }),
      providesTags: ["Expense"],
    }),
  }),
});

export const { useGetExpensesQuery } = expensesApi;
