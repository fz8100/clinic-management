import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

interface InventoryItem {
  productId: string;
  clinicId: string;
  name: string;
  description: string;
  quantity: number;
  minQuantity: number;
  price: number;
  supplier: string;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export const inventoryApi = createApi({
  reducerPath: "inventoryApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4341/api"
    }/inventory`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Inventory"],
  endpoints: (builder) => ({
    getInventory: builder.query<
      { inventory: InventoryItem[] },
      { clinicId?: string }
    >({
      query: (params) => ({
        url: "/",
        params,
      }),
      providesTags: ["Inventory"],
    }),
  }),
});

export const { useGetInventoryQuery } = inventoryApi;
