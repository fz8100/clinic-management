import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";

export interface InventoryProduct {
  productId: string;
  clinicId: string;
  productName: string;
  category: 'medical_devices' | 'medications' | 'supplies' | 'equipment' | 'consumables' | 'other';
  description: string;
  quantity: number;
  unitPrice: number;
  supplier: string;
  expiryDate: string | null;
  minimumStock: number;
  imageUrl: string | null;
  status: 'active' | 'inactive' | 'discontinued' | 'deleted';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface Category {
  value: string;
  label: string;
}

export interface InventoryFilters {
  search?: string;
  category?: string;
  limit?: number;
  offset?: number;
}

export interface InventoryResponse {
  inventory: InventoryProduct[];
  count: number;
  hasMore: boolean;
}

export interface CreateInventoryRequest {
  productName: string;
  category: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  supplier?: string;
  expiryDate?: string;
  minimumStock?: number;
  imageUrl?: string;
}

export interface UpdateInventoryRequest {
  productName?: string;
  category?: string;
  description?: string;
  quantity?: number;
  unitPrice?: number;
  supplier?: string;
  expiryDate?: string;
  minimumStock?: number;
  imageUrl?: string;
  status?: 'active' | 'inactive' | 'discontinued';
}

export const inventoryApi = createApi({
  reducerPath: "inventoryApi",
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
  tagTypes: ["Inventory", "Categories"],
  endpoints: (builder) => ({
    // Get inventory items with filters
    getInventory: builder.query<InventoryResponse, { clinicId?: string } & InventoryFilters>({
      query: ({ clinicId, ...filters }) => ({
        url: "/inventory",
        params: {
          ...(clinicId && { clinicId }),
          ...filters,
        },
      }),
      providesTags: ["Inventory"],
    }),

    // Get single inventory item
    getInventoryItem: builder.query<{ product: InventoryProduct }, string>({
      query: (productId) => `/inventory/${productId}`,
      providesTags: (_result, _error, productId) => [
        { type: "Inventory", id: productId },
      ],
    }),

    // Create inventory item
    createInventoryItem: builder.mutation<
      { message: string; product: InventoryProduct },
      CreateInventoryRequest
    >({
      query: (data) => ({
        url: "/inventory",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Inventory"],
    }),

    // Update inventory item
    updateInventoryItem: builder.mutation<
      { message: string; product: InventoryProduct },
      { productId: string; data: UpdateInventoryRequest }
    >({
      query: ({ productId, data }) => ({
        url: `/inventory/${productId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        "Inventory",
        { type: "Inventory", id: productId },
      ],
    }),

    // Delete inventory item
    deleteInventoryItem: builder.mutation<{ message: string }, string>({
      query: (productId) => ({
        url: `/inventory/${productId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Inventory"],
    }),

    // Get categories
    getCategories: builder.query<{ categories: Category[] }, void>({
      query: () => "/inventory/categories/list",
      providesTags: ["Categories"],
    }),
  }),
});

export const {
  useGetInventoryQuery,
  useGetInventoryItemQuery,
  useCreateInventoryItemMutation,
  useUpdateInventoryItemMutation,
  useDeleteInventoryItemMutation,
  useGetCategoriesQuery,
} = inventoryApi;
