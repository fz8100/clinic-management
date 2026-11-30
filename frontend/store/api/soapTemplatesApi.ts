import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithRateLimit } from "../middleware/errorMiddleware";

export interface SOAPTemplateQuestion {
  id: string;
  label: string;
  type: 'short-answer' | 'long-answer' | 'multiple-choice' | 'dropdown' | 'pain-scale' | 'checkbox' | 'date' | 'numeric' | 'body-chart';
  required?: boolean;
  placeholder?: string;
  options?: string[];
  min?: number;
  max?: number;
  displayIf?: {
    questionId: string;
    value: any;
  };
  bodyChartType?: 'front-male' | 'back-male' | 'front-female' | 'back-female';
}

export interface SOAPTemplateSection {
  questions: SOAPTemplateQuestion[];
}

export interface SOAPTemplateSections {
  subjective: SOAPTemplateSection;
  objective: SOAPTemplateSection;
  assessment: SOAPTemplateSection;
  plan: SOAPTemplateSection;
}

export interface BodyChartConfig {
  enabled: boolean;
  allowedViews: ('front-male' | 'back-male' | 'front-female' | 'back-female')[];
  markerTypes: {
    id: string;
    label: string;
    color: string;
    icon: string;
  }[];
}

export interface SOAPTemplate {
  templateId: string;
  templateName: string;
  description?: string;
  sections?: SOAPTemplateSections; // Optional - not included in list views for performance
  bodyChartConfig?: BodyChartConfig;
  clinicId: string;
  createdBy: string;
  createdByName: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  version?: number;
  // Fields from optimized list view
  questionCount?: number; // Pre-calculated total questions across all sections
  hasBodyChart?: boolean; // Whether body chart is enabled
}

export interface CreateSOAPTemplateRequest {
  templateName: string;
  description?: string;
  sections: SOAPTemplateSections;
  bodyChartConfig?: BodyChartConfig;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface UpdateSOAPTemplateRequest {
  templateName?: string;
  description?: string;
  sections?: SOAPTemplateSections;
  bodyChartConfig?: BodyChartConfig;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface SOAPTemplatesResponse {
  templates: SOAPTemplate[];
  count: number;
  pagination?: {
    limit: number;
    offset: number;
    total: number;
    hasMore: boolean;
    nextOffset?: number;
  };
}

export const soapTemplatesApi = createApi({
  reducerPath: "soapTemplatesApi",
  baseQuery: (args, api, extraOptions) => {
    if (typeof args === 'string') {
      args = { url: `/soap-templates${args}` };
    } else if (args && typeof args === 'object' && 'url' in args) {
      args = { ...args, url: `/soap-templates${args.url}` };
    }
    return baseQueryWithRateLimit(args, api, extraOptions);
  },
  tagTypes: ["SOAPTemplate"],
  // Keep unused data for offline support
  keepUnusedDataFor: 300,
  // Refetch on network recovery
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // Enhanced templates query with pagination
    getSOAPTemplates: builder.query<
      SOAPTemplatesResponse,
      { scope?: 'user' | 'clinic' | 'all'; limit?: number; offset?: number; search?: string }
    >({
      query: ({ scope = 'user', limit = 20, offset = 0, search }) => ({
        url: '/',
        params: { scope, limit, offset, search }
      }),
      providesTags: (result) => [
        { type: 'SOAPTemplate', id: 'LIST' },
        ...(result?.templates?.map(({ templateId }) => ({ 
          type: 'SOAPTemplate' as const, 
          id: templateId 
        })) ?? [])
      ],
      // Merge paginated results
      serializeQueryArgs: ({ queryArgs }) => {
        const { scope, search } = queryArgs;
        return `templates-${scope}-${search || 'all'}`;
      },
      merge: (currentCache, newItems, { arg: { offset = 0 } }) => {
        if (offset === 0) {
          return newItems;
        }
        return {
          ...newItems,
          templates: [...(currentCache.templates || []), ...(newItems.templates || [])],
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg?.scope !== previousArg?.scope || currentArg?.search !== previousArg?.search;
      }
    }),

    // Get single SOAP template
    getSOAPTemplate: builder.query<{ template: SOAPTemplate }, string>({
      query: (templateId) => `/${templateId}`,
      providesTags: (_result, _error, templateId) => [
        { type: "SOAPTemplate", id: templateId },
      ],
    }),

    // Create SOAP template with optimistic updates
    createSOAPTemplate: builder.mutation<
      { message: string; template: SOAPTemplate },
      CreateSOAPTemplateRequest
    >({
      query: (data) => ({
        url: '/',
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: 'SOAPTemplate', id: 'LIST' }],
      onQueryStarted: async (data, { dispatch, queryFulfilled }) => {
        try {
          await queryFulfilled;
        } catch (error) {
          console.error('Create template failed:', error);
        }
      }
    }),

    // Update SOAP template
    updateSOAPTemplate: builder.mutation<
      { message: string; template: SOAPTemplate },
      { templateId: string; data: UpdateSOAPTemplateRequest; version?: number }
    >({
      query: ({ templateId, data, version }) => ({
        url: `/${templateId}`,
        method: "PUT",
        body: { ...data, version },
      }),
      invalidatesTags: (_result, _error, { templateId }) => [
        { type: "SOAPTemplate", id: templateId },
      ],
    }),

    // Delete SOAP template
    deleteSOAPTemplate: builder.mutation<{ message: string }, string>({
      query: (templateId) => ({
        url: `/${templateId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["SOAPTemplate"],
    }),

    // Duplicate SOAP template
    duplicateSOAPTemplate: builder.mutation<
      { message: string; template: SOAPTemplate },
      { templateId: string; templateName: string }
    >({
      query: ({ templateId, templateName }) => ({
        url: `/${templateId}/duplicate`,
        method: "POST",
        body: { templateName },
      }),
      invalidatesTags: [{ type: 'SOAPTemplate', id: 'LIST' }],
    }),

    // Batch operations for bulk actions
    createSOAPTemplates: builder.mutation<
      { message: string; count: number },
      { templates: CreateSOAPTemplateRequest[] }
    >({
      query: ({ templates }) => ({
        url: '/bulk',
        method: 'POST',
        body: { templates }
      }),
      invalidatesTags: [{ type: 'SOAPTemplate', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetSOAPTemplatesQuery,
  useGetSOAPTemplateQuery,
  useCreateSOAPTemplateMutation,
  useUpdateSOAPTemplateMutation,
  useDeleteSOAPTemplateMutation,
  useDuplicateSOAPTemplateMutation,
  useCreateSOAPTemplatesMutation,
} = soapTemplatesApi;