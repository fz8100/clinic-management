import { isRejectedWithValue } from '@reduxjs/toolkit'
import type { MiddlewareAPI, Middleware } from '@reduxjs/toolkit'
import { addToast } from '../slices/uiSlice'
import { fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { RootState } from '../index'

// Custom base query with rate limit handling
export const baseQueryWithRetry = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api",
  credentials: 'include',
  prepareHeaders: (headers, { getState, endpoint, extra }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }
    // Always set Accept header
    headers.set("Accept", "application/json");
    return headers;
  },
});

// Wrapper that handles rate limiting and error recovery
export const baseQueryWithRateLimit = async (args: any, api: any, extraOptions: any) => {
  let result = await baseQueryWithRetry(args, api, extraOptions);
  
  // Handle rate limiting with exponential backoff
  if (result.error && result.error.status === 429) {
    const retryAfter = (result.error.data as any)?.retryAfter || 1000; // Default 1 second
    console.warn(`Rate limited. Retrying after ${retryAfter}ms`);
    
    // Wait before retrying
    await new Promise(resolve => setTimeout(resolve, retryAfter));
    
    // Retry the request with fresh headers
    result = await baseQueryWithRetry(args, api, extraOptions);
  }
  
  // Handle network errors that might cause CORS issues
  if (result.error && typeof result.error.status === 'string') {
    // Convert string errors to a more manageable format
    if (result.error.status === 'FETCH_ERROR' || result.error.status === 'PARSING_ERROR') {
      console.warn('Network error detected:', result.error);
      
      // Check if it's a CORS error
      const errorMessage = result.error.error || '';
      const isCorsError = errorMessage.includes('CORS') || 
                         errorMessage.includes('Access-Control-Allow-Origin') ||
                         errorMessage.includes('has been blocked by CORS policy');
      
      if (isCorsError) {
        console.error('CORS ERROR DETECTED:', {
          endpoint: args,
          error: result.error,
          timestamp: new Date().toISOString()
        });
        
        return {
          error: {
            status: 'CORS_ERROR',
            data: {
              message: 'CORS policy error. Please check server configuration.',
              originalError: result.error,
              troubleshooting: {
                check: [
                  'Backend server is running on correct port (4379)',
                  'Frontend URL is in ALLOWED_ORIGINS environment variable',
                  'CORS middleware is properly configured'
                ]
              }
            }
          }
        };
      }
      
      // Don't propagate other network errors that could cause cascade failures
      return {
        error: {
          status: 'CUSTOM_ERROR',
          data: {
            message: 'Network connectivity issue. Please check your connection and try again.'
          }
        }
      };
    }
  }
  
  return result;
};

/**
 * Log a warning and show a toast for any RTK Query errors
 */
export const rtkQueryErrorLogger: Middleware =
  (api: MiddlewareAPI) => (next) => (action) => {
    if (isRejectedWithValue(action)) {
      console.warn('RTK Query Error:', action)

      // Skip toast for certain error types to prevent spam
      const skipToast = action.payload?.status === 'CUSTOM_ERROR' && 
                       action.payload?.data?.message?.includes('Network connectivity');

      if (!skipToast) {
        // Extract error message
        let errorMessage = 'An unexpected error occurred'
        
        if (action.payload?.data?.message) {
          errorMessage = action.payload.data.message
        } else if (action.payload?.data?.error) {
          errorMessage = action.payload.data.error
        } else if (action.payload?.error) {
          errorMessage = action.payload.error
        } else if (action.error?.message) {
          errorMessage = action.error.message
        }

        // Handle specific HTTP status codes
        if (action.payload?.status) {
          switch (action.payload.status) {
            case 401:
              errorMessage = 'Your session has expired. Please log in again.'
              // Could trigger logout here
              break
            case 403:
              errorMessage = 'You do not have permission to perform this action.'
              break
            case 404:
              errorMessage = 'The requested resource was not found.'
              break
            case 429:
              // Don't show toast for rate limiting - it's handled automatically
              return next(action)
            case 500:
              errorMessage = 'Server error. Please try again later.'
              break
            case 'FETCH_ERROR':
              errorMessage = 'Network error. Please check your connection.'
              break
            case 'PARSING_ERROR':
              errorMessage = 'Unable to process server response.'
              break
            case 'CUSTOM_ERROR':
              // Custom error message is already set
              break
            case 'CORS_ERROR':
              errorMessage = 'CORS configuration error. Please contact system administrator.'
              // Log detailed CORS error for debugging
              console.group('🚨 CORS ERROR DETAILS')
              console.error('This is a CORS configuration issue that needs to be fixed:')
              console.error('Error payload:', action.payload)
              console.error('Troubleshooting steps:', action.payload?.data?.troubleshooting)
              console.groupEnd()
              break
          }
        }

        // Show toast notification
        api.dispatch(
          addToast({
            title: 'Error',
            description: errorMessage,
            type: 'error'
          })
        )
      }
    }

    return next(action)
  }