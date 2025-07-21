import { isRejectedWithValue } from '@reduxjs/toolkit'
import type { MiddlewareAPI, Middleware } from '@reduxjs/toolkit'
import { addToast } from '../slices/uiSlice'

/**
 * Log a warning and show a toast for any RTK Query errors
 */
export const rtkQueryErrorLogger: Middleware =
  (api: MiddlewareAPI) => (next) => (action) => {
    if (isRejectedWithValue(action)) {
      console.warn('RTK Query Error:', action)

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
            errorMessage = 'Too many requests. Please slow down.'
            break
          case 500:
            errorMessage = 'Server error. Please try again later.'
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

    return next(action)
  }