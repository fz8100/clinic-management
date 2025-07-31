'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { 
  selectIsAuthenticated, 
  selectSessionExpiry, 
  selectCurrentUser,
  logout, 
  updateActivity 
} from '@/store/slices/authSlice'
import { Button } from '@/components/ui/button'
import { useRefreshTokenMutation } from '@/store/api/authApi'

export const SessionTimeout = () => {
  const router = useRouter()
  const pathname = usePathname()
  const dispatch = useAppDispatch()
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const sessionExpiry = useAppSelector(selectSessionExpiry)
  const currentUser = useAppSelector(selectCurrentUser)
  const [refreshToken] = useRefreshTokenMutation()
  
  const [showWarning, setShowWarning] = useState(false)
  const [timeLeft, setTimeLeft] = useState(0)
  const sessionTimerRef = useRef<NodeJS.Timeout | null>(null)
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null)
  const countdownRef = useRef<NodeJS.Timeout | null>(null)

  const SESSION_DURATION = 30 * 60 * 1000 // 30 minutes
  const WARNING_TIME = 5 * 60 * 1000 // 5 minutes before expiry

  const logoutUser = useCallback((reason = 'timeout') => {
    // Clear all timers
    if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current)
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current)
    if (countdownRef.current) clearTimeout(countdownRef.current)
    
    setShowWarning(false)
    dispatch(logout())
    
    // Redirect based on current user role and reason
    const redirectPath = `/auth/login?reason=${reason}`
    if (pathname !== '/auth/login') {
      router.push(redirectPath)
    }
  }, [dispatch, router, pathname])

  const startCountdown = useCallback(() => {
    if (!sessionExpiry) return
    
    const updateCountdown = () => {
      const now = Date.now()
      const remaining = Math.max(0, sessionExpiry - now)
      setTimeLeft(remaining)
      
      if (remaining <= 0) {
        logoutUser('expired')
      } else if (remaining <= WARNING_TIME && !showWarning) {
        setShowWarning(true)
      }
    }
    
    updateCountdown()
    countdownRef.current = setInterval(updateCountdown, 1000)
  }, [sessionExpiry, showWarning, logoutUser, WARNING_TIME])

  const extendSession = useCallback(async () => {
    try {
      // Attempt to refresh the token to extend session
      const result = await refreshToken({ 
        refreshToken: sessionExpiry ? 'auto-refresh' : '' 
      }).unwrap()
      
      setShowWarning(false)
      setTimeLeft(0)
      
      // Update user activity
      dispatch(updateActivity())
      
      if (countdownRef.current) {
        clearInterval(countdownRef.current)
      }
      
      // Restart countdown with new expiry
      setTimeout(startCountdown, 100)
      
    } catch (error) {
      console.error('Failed to extend session:', error)
      logoutUser('refresh-failed')
    }
  }, [refreshToken, sessionExpiry, dispatch, startCountdown, logoutUser])

  const handleUserActivity = useCallback(() => {
    if (isAuthenticated) {
      dispatch(updateActivity())
    }
  }, [isAuthenticated, dispatch])

  // Monitor user activity
  useEffect(() => {
    if (!isAuthenticated) return

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click']
    
    events.forEach(event => {
      document.addEventListener(event, handleUserActivity, true)
    })

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleUserActivity, true)
      })
    }
  }, [isAuthenticated, handleUserActivity])

  // Monitor session expiry and start countdown
  useEffect(() => {
    if (!isAuthenticated || !sessionExpiry) {
      // Clear timers if not authenticated
      if (countdownRef.current) clearInterval(countdownRef.current)
      setShowWarning(false)
      return
    }

    // Check if session is already expired
    if (sessionExpiry <= Date.now()) {
      logoutUser('expired')
      return
    }

    // Start countdown timer
    startCountdown()

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current)
    }
  }, [isAuthenticated, sessionExpiry, startCountdown, logoutUser])

  // Handle logout on route change if session expired
  useEffect(() => {
    if (!isAuthenticated && pathname !== '/auth/login' && pathname !== '/auth/register') {
      router.push('/auth/login?reason=unauthorized')
    }
  }, [isAuthenticated, pathname, router])

  // Format time remaining
  const formatTime = (milliseconds: number) => {
    const minutes = Math.floor(milliseconds / 60000)
    const seconds = Math.floor((milliseconds % 60000) / 1000)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  if (!showWarning || !isAuthenticated) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center">
      <div className="bg-card p-6 rounded-lg shadow-lg max-w-md w-full mx-4 border border-orange-200">
        <div className="flex items-center mb-4">
          <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center mr-3">
            <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-card-foreground">
              Session Expiring Soon
            </h3>
            <p className="text-sm text-orange-600">
              Time remaining: {formatTime(timeLeft)}
            </p>
          </div>
        </div>
        
        <p className="text-muted-foreground mb-6">
          Your session will expire soon for security reasons. You will be automatically 
          logged out to protect your account and patient data.
        </p>
        
        <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-4">
          <p className="text-sm text-blue-800">
            <strong>For {currentUser?.role === 'patient' ? 'patients' : 'healthcare professionals'}:</strong> 
            {currentUser?.role === 'patient' 
              ? ' Your medical information is protected by automatic logout.' 
              : ' Patient data protection requires secure session management.'
            }
          </p>
        </div>

        <div className="flex justify-end space-x-3">
          <Button 
            variant="secondary"
            onClick={() => logoutUser('manual')}
            className="border-gray-300"
          >
            Logout Now
          </Button>
          <Button 
            onClick={extendSession}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Extend Session
          </Button>
        </div>
      </div>
    </div>
  )
}