'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAppDispatch } from '@/hooks/redux'
import { logout } from '@/store/slices/authSlice'

interface LogoutMessage {
  title: string
  message: string
  type: 'info' | 'warning' | 'error'
  icon: string
}

const getLogoutMessage = (reason: string): LogoutMessage => {
  switch (reason) {
    case 'timeout':
      return {
        title: 'Session Timeout',
        message: 'Your session has expired due to inactivity. Please log in again to continue.',
        type: 'warning',
        icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z'
      }
    case 'expired':
      return {
        title: 'Session Expired',
        message: 'Your session has expired for security reasons. Please log in again.',
        type: 'error',
        icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'
      }
    case 'refresh-failed':
      return {
        title: 'Authentication Error',
        message: 'Unable to refresh your session. Please log in again.',
        type: 'error',
        icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z'
      }
    case 'unauthorized':
      return {
        title: 'Access Required',
        message: 'Please log in to access this area of the application.',
        type: 'info',
        icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
      }
    case 'manual':
      return {
        title: 'Logged Out',
        message: 'You have been successfully logged out.',
        type: 'info',
        icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
      }
    default:
      return {
        title: 'Login Required',
        message: 'Please log in to continue.',
        type: 'info',
        icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
      }
  }
}

export const LogoutRedirect = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const dispatch = useAppDispatch()
  const [logoutMessage, setLogoutMessage] = useState<LogoutMessage | null>(null)
  const [showMessage, setShowMessage] = useState(false)

  useEffect(() => {
    const reason = searchParams.get('reason')
    
    if (reason) {
      // Ensure user is logged out
      dispatch(logout())
      
      // Set and show appropriate message
      const message = getLogoutMessage(reason)
      setLogoutMessage(message)
      setShowMessage(true)
      
      // Auto-hide message after 5 seconds
      const timer = setTimeout(() => {
        setShowMessage(false)
        // Clean up URL by removing reason parameter
        const newUrl = new URL(window.location.href)
        newUrl.searchParams.delete('reason')
        router.replace(newUrl.pathname + newUrl.search)
      }, 5000)
      
      return () => clearTimeout(timer)
    }
  }, [searchParams, dispatch, router])

  if (!showMessage || !logoutMessage) return null

  const bgColor = {
    info: 'bg-blue-50 border-blue-200',
    warning: 'bg-orange-50 border-orange-200', 
    error: 'bg-red-50 border-red-200'
  }[logoutMessage.type]

  const textColor = {
    info: 'text-blue-800',
    warning: 'text-orange-800',
    error: 'text-red-800'
  }[logoutMessage.type]

  const iconColor = {
    info: 'text-blue-600',
    warning: 'text-orange-600',
    error: 'text-red-600'
  }[logoutMessage.type]

  return (
    <div className="fixed top-4 right-4 z-50 max-w-sm">
      <div className={`${bgColor} border rounded-lg p-4 shadow-lg`}>
        <div className="flex items-start">
          <div className={`flex-shrink-0 ${iconColor}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={logoutMessage.icon} />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className={`text-sm font-medium ${textColor}`}>
              {logoutMessage.title}
            </h3>
            <p className={`mt-1 text-sm ${textColor}`}>
              {logoutMessage.message}
            </p>
          </div>
          <button
            className={`ml-auto -mx-1.5 -my-1.5 ${textColor} hover:bg-gray-200 rounded-lg p-1.5 inline-flex h-8 w-8`}
            onClick={() => setShowMessage(false)}
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}