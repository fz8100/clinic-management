import { useAppDispatch } from './redux'
import { addToast } from '@/store/slices/uiSlice'

type ToastType = 'success' | 'error' | 'warning' | 'info'

interface ToastOptions {
  duration?: number
  type?: ToastType
}

export function useToast() {
  const dispatch = useAppDispatch()

  const toast = {
    success: (title: string, description?: string, options?: Omit<ToastOptions, 'type'>) => {
      dispatch(addToast({
        title,
        description,
        type: 'success',
        duration: options?.duration || 5000
      }))
    },
    error: (title: string, description?: string, options?: Omit<ToastOptions, 'type'>) => {
      dispatch(addToast({
        title,
        description,
        type: 'error',
        duration: options?.duration || 5000
      }))
    },
    warning: (title: string, description?: string, options?: Omit<ToastOptions, 'type'>) => {
      dispatch(addToast({
        title,
        description,
        type: 'warning',
        duration: options?.duration || 5000
      }))
    },
    info: (title: string, description?: string, options?: Omit<ToastOptions, 'type'>) => {
      dispatch(addToast({
        title,
        description,
        type: 'info',
        duration: options?.duration || 5000
      }))
    },
    default: (title: string, description?: string, options?: Omit<ToastOptions, 'type'>) => {
      dispatch(addToast({
        title,
        description,
        type: 'info',
        duration: options?.duration || 5000
      }))
    }
  }

  // For compatibility with react-hot-toast API
  const legacyToast = (message: string, options?: ToastOptions) => {
    dispatch(addToast({
      title: message,
      type: options?.type || 'info',
      duration: options?.duration || 5000
    }))
  }

  return { toast: Object.assign(legacyToast, toast) }
}