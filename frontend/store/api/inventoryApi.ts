import { createApi } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../index";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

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
  sortBy?: "lowStock" | "createdAt" | "productName" | "quantity";
  sortOrder?: "asc" | "desc";
  limit?: number;
  page?: number;
}

export interface InventoryResponse {
  inventory: InventoryProduct[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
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
  baseQuery: baseQueryWithRateLimit,
  tagTypes: ["Inventory", "Categories", "InventoryAlert"],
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
      providesTags: (result, error, { clinicId, category, search }) => {
        const tags: Array<{ type: "Inventory" | "Categories" | "InventoryAlert"; id?: string }> = [
          { type: "Inventory" as const }
        ];
        if (clinicId) {
          tags.push({ type: "Inventory" as const, id: clinicId });
        }
        if (category) {
          tags.push({ type: "Inventory" as const, id: `category:${category}` });
        }
        if (search) {
          tags.push({ type: "Inventory" as const, id: `search:${search}` });
        }
        return [...tags, ...((result?.inventory ?? []).map((item) => ({ type: "Inventory" as const, id: item.productId })))];
      },
      keepUnusedDataFor: 180, // 3 minutes cache for inventory
      refetchOnMountOrArgChange: 180,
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
      CreateInventoryRequest & { clinicId: string }
    >({
      query: (data) => ({
        url: "/inventory",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Inventory", "InventoryAlert"],
      async onQueryStarted(data, { dispatch, queryFulfilled }) {
        // Optimistic update: Add product to inventory cache immediately
        const optimisticProduct: InventoryProduct = {
          productId: `temp-${Date.now()}`,
          clinicId: data.clinicId,
          productName: data.productName,
          category: data.category as any,
          description: data.description || '',
          quantity: data.quantity,
          unitPrice: data.unitPrice,
          supplier: data.supplier || '',
          expiryDate: data.expiryDate || null,
          minimumStock: data.minimumStock || 0,
          imageUrl: data.imageUrl || null,
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: 'current-user',
          updatedBy: 'current-user'
        };

        const patchResult = dispatch(
          inventoryApi.util.updateQueryData(
            'getInventory',
            { clinicId: data.clinicId },
            (draft) => {
              draft.inventory.unshift(optimisticProduct);
              if (draft.pagination) {
                draft.pagination.totalItems += 1;
                draft.pagination.totalPages = Math.ceil(draft.pagination.totalItems / draft.pagination.itemsPerPage);
              }
            }
          )
        );

        try {
          const { data: result } = await queryFulfilled;
          // Update with real data from server
          dispatch(
            inventoryApi.util.updateQueryData(
              'getInventory',
              { clinicId: data.clinicId },
              (draft) => {
                const index = draft.inventory.findIndex(
                  product => product.productId === optimisticProduct.productId
                );
                if (index !== -1) {
                  draft.inventory[index] = result.product;
                }
              }
            )
          );
        } catch (error) {
          // Rollback optimistic update on error
          patchResult.undo();
        }
      },
    }),

    // Update inventory item
    updateInventoryItem: builder.mutation<
      { message: string; product: InventoryProduct },
      { productId: string; data: UpdateInventoryRequest; clinicId?: string }
    >({
      query: ({ productId, data }) => ({
        url: `/inventory/${productId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        "Inventory",
        "InventoryAlert",
        { type: "Inventory", id: productId },
      ],
      async onQueryStarted({ productId, data, clinicId }, { dispatch, queryFulfilled }) {
        // Optimistic update: Update product in all relevant queries
        const patches: any[] = [];
        
        // Update in getInventory query
        patches.push(
          dispatch(
            inventoryApi.util.updateQueryData(
              'getInventory',
              { clinicId },
              (draft) => {
                const product = draft.inventory.find(
                  p => p.productId === productId
                );
                if (product) {
                  Object.assign(product, data, {
                    updatedAt: new Date().toISOString(),
                    updatedBy: 'current-user'
                  });
                }
              }
            )
          )
        );

        // Update in getInventoryItem query
        patches.push(
          dispatch(
            inventoryApi.util.updateQueryData(
              'getInventoryItem',
              productId,
              (draft) => {
                Object.assign(draft.product, data, {
                  updatedAt: new Date().toISOString(),
                  updatedBy: 'current-user'
                });
              }
            )
          )
        );

        try {
          const { data: result } = await queryFulfilled;
          // Update with real data from server
          dispatch(
            inventoryApi.util.updateQueryData(
              'getInventory',
              { clinicId },
              (draft) => {
                const product = draft.inventory.find(
                  p => p.productId === productId
                );
                if (product) {
                  Object.assign(product, result.product);
                }
              }
            )
          );

          dispatch(
            inventoryApi.util.updateQueryData(
              'getInventoryItem',
              productId,
              (draft) => {
                Object.assign(draft.product, result.product);
              }
            )
          );
        } catch (error) {
          // Rollback all optimistic updates on error
          patches.forEach(patch => patch.undo());
        }
      },
    }),

    // Delete inventory item
    deleteInventoryItem: builder.mutation<{ message: string }, { productId: string; clinicId: string }>({
      query: ({ productId }) => ({
        url: `/inventory/${productId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Inventory", "InventoryAlert"],
      async onQueryStarted({ productId, clinicId }, { dispatch, queryFulfilled }) {
        // Optimistic update: Remove product from cache
        const patchResult = dispatch(
          inventoryApi.util.updateQueryData(
            'getInventory',
            { clinicId },
            (draft) => {
              draft.inventory = draft.inventory.filter(
                product => product.productId !== productId
              );
              if (draft.pagination) {
                draft.pagination.totalItems = Math.max(0, draft.pagination.totalItems - 1);
                draft.pagination.totalPages = Math.ceil(draft.pagination.totalItems / draft.pagination.itemsPerPage);
              }
            }
          )
        );

        try {
          await queryFulfilled;
          // Success - optimistic update was correct
        } catch (error) {
          // Rollback optimistic update on error
          patchResult.undo();
        }
      },
    }),

    // Get categories
    getCategories: builder.query<{ categories: Category[] }, void>({
      query: () => "/inventory/categories/list",
      providesTags: ["Categories"],
    }),

    // Upload product image
    uploadInventoryImage: builder.mutation<{ message: string; imageId: string; s3Key: string }, { productId: string; imageFile: File }>({
      query: ({ productId, imageFile }) => {
        const formData = new FormData();
        formData.append('productImage', imageFile);
        return {
          url: `/inventory-images/upload/${productId}`,
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: (result, error, { productId }) => [
        { type: "Inventory", id: productId },
        "Inventory",
      ],
    }),

    // Get product image
    getInventoryImage: builder.query<{ imageUrl: string; s3Key: string }, string>({
      query: (productId) => `/inventory-images/${productId}/image`,
      providesTags: (result, error, productId) => [{ type: "Inventory", id: productId }],
    }),

    // Delete product image
    deleteInventoryImage: builder.mutation<{ message: string }, string>({
      query: (productId) => ({
        url: `/inventory-images/${productId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, productId) => [
        { type: "Inventory", id: productId },
        "Inventory",
      ],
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
  useUploadInventoryImageMutation,
  useGetInventoryImageQuery,
  useDeleteInventoryImageMutation,
} = inventoryApi;
