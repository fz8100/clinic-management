import { isRejectedWithValue } from '@reduxjs/toolkit'
import type { MiddlewareAPI, Middleware } from '@reduxjs/toolkit'
import { addToast } from '../slices/uiSlice'
import { fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { RootState } from '../index'
import { logout, updateTokens } from '../slices/authSlice'
import { authApi } from '../api/authApi'

// Custom base query with automatic token refresh and session handling
export const baseQueryWithRetry = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api",
  credentials: 'include',
  prepareHeaders: (headers, { getState, endpoint, extra }) => {
    const state = getState() as RootState;
    const token = state.auth.accessToken;
    
    // Check if session is expired before making request
    if (state.auth.sessionExpiry && state.auth.sessionExpiry < Date.now()) {
      console.warn('Session expired, clearing auth state');
      // Session expired, don't include token
      return headers;
    }
    
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }
    // Always set Accept header
    headers.set("Accept", "application/json");
    return headers;
  },
});

// Enhanced base query with automatic token refresh
export const baseQueryWithAuth = async (args: any, api: any, extraOptions: any) => {
  const state = api.getState() as RootState;
  
  // Check if session is expired
  if (state.auth.sessionExpiry && state.auth.sessionExpiry < Date.now()) {
    console.warn('Session expired, logging out user');
    api.dispatch(logout());
    
    // Redirect to login will be handled by the session component
    return {
      error: {
        status: 401,
        data: { message: 'Session expired. Please log in again.' },
      },
    };
  }
  
  // Make the initial request
  let result = await baseQueryWithRetry(args, api, extraOptions);
  
  // Handle 401 errors by attempting token refresh
  if (result.error && result.error.status === 401) {
    const refreshToken = state.auth.refreshToken;
    
    if (refreshToken && !args.url?.includes('/auth/refresh')) {
      console.log('Access token expired, attempting refresh...');
      
      try {
        // Attempt to refresh the token
        const refreshResult = await baseQueryWithRetry(
          {
            url: '/auth/refresh',
            method: 'POST',
            body: { refreshToken },
          },
          api,
          extraOptions
        );
        
        if (refreshResult.data) {
          // Update tokens in state
          const refreshData = refreshResult.data as any;
          api.dispatch(updateTokens({
            accessToken: refreshData.accessToken,
            refreshToken: refreshData.refreshToken,
            expiresIn: refreshData.expiresIn,
          }));
          
          // Retry the original request with new token
          result = await baseQueryWithRetry(args, api, extraOptions);
          
          console.log('Token refreshed successfully, retrying request');
        } else {
          // Refresh failed, logout user
          console.warn('Token refresh failed, logging out user');
          api.dispatch(logout());
          
          return {
            error: {
              status: 401,
              data: { message: 'Session expired. Please log in again.' },
            },
          };
        }
      } catch (error) {
        console.error('Token refresh error:', error);
        api.dispatch(logout());
        
        return {
          error: {
            status: 401,
            data: { message: 'Session expired. Please log in again.' },
          },
        };
      }
    } else {
      // No refresh token or this is already a refresh request, logout
      api.dispatch(logout());
      
      return {
        error: {
          status: 401,
          data: { message: 'Session expired. Please log in again.' },
        },
      };
    }
  }
  
  return result;
};

// Wrapper that handles rate limiting, authentication and error recovery
export const baseQueryWithRateLimit = async (args: any, api: any, extraOptions: any) => {
  let result = await baseQueryWithAuth(args, api, extraOptions);
  
  // Handle rate limiting with exponential backoff
  if (result.error && result.error.status === 429) {
    const retryAfter = (result.error.data as any)?.retryAfter || 1000; // Default 1 second
    console.warn(`Rate limited. Retrying after ${retryAfter}ms`);
    
    // Wait before retrying
    await new Promise(resolve => setTimeout(resolve, retryAfter));
    
    // Retry the request with fresh headers and auth
    result = await baseQueryWithAuth(args, api, extraOptions);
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
      const skipToast = (action.payload?.status === 'CUSTOM_ERROR' && 
                       action.payload?.data?.message?.includes('Network connectivity')) ||
                       // Skip toast for image API 404 errors since we have fallbacks
                       (action.payload?.status === 404 && 
                        action.meta?.arg?.endpointName && 
                        (action.meta.arg.endpointName.includes('Image') || 
                         action.meta.arg.endpointName.includes('image')));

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
              // Don't auto-logout for every 401 - let components handle it
              errorMessage = 'Authentication required. Please log in to continue.'
              // Don't skip the action, let it propagate for proper error handling
              break;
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