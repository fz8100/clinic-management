import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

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
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api"
    }/expenses`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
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
