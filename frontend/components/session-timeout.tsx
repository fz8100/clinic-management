'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { selectIsAuthenticated, logout } from '@/store/slices/authSlice'
import { Button } from '@/components/ui/button'

export const SessionTimeout = () => {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const [showWarning, setShowWarning] = useState(false)
  const [sessionTimer, setSessionTimer] = useState<NodeJS.Timeout | null>(null)
  const [warningTimer, setWarningTimer] = useState<NodeJS.Timeout | null>(null)

  const SESSION_DURATION = 30 * 60 * 1000 // 30 minutes
  const WARNING_TIME = 5 * 60 * 1000 // 5 minutes before expiry

  const resetSessionTimer = () => {
    if (sessionTimer) clearTimeout(sessionTimer)
    if (warningTimer) clearTimeout(warningTimer)

    const newWarningTimer = setTimeout(() => {
      setShowWarning(true)
    }, SESSION_DURATION - WARNING_TIME)

    const newSessionTimer = setTimeout(() => {
      logoutUser()
    }, SESSION_DURATION)

    setWarningTimer(newWarningTimer)
    setSessionTimer(newSessionTimer)
  }

  const logoutUser = () => {
    dispatch(logout())
    router.push('/auth/login?reason=timeout')
  }

  const extendSession = () => {
    setShowWarning(false)
    resetSessionTimer()
  }

  useEffect(() => {
    if (!isAuthenticated) return

    // Reset timer on user activity
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart']
    
    const handleActivity = () => {
      if (isAuthenticated) {
        resetSessionTimer()
      }
    }

    events.forEach(event => {
      document.addEventListener(event, handleActivity, true)
    })

    // Initialize timer
    resetSessionTimer()

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity, true)
      })
      if (sessionTimer) clearTimeout(sessionTimer)
      if (warningTimer) clearTimeout(warningTimer)
    }
  }, [isAuthenticated])

  if (!showWarning || !isAuthenticated) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center">
      <div className="bg-card p-6 rounded-lg shadow-lg max-w-md w-full mx-4">
        <h3 className="text-lg font-semibold text-card-foreground mb-4">
          Session Expiring Soon
        </h3>
        <p className="text-muted-foreground mb-6">
          Your session will expire in 5 minutes for security reasons. 
          Would you like to extend your session?
        </p>
        <div className="flex justify-end space-x-3">
          <Button 
            variant="secondary"
            onClick={logoutUser}
          >
            Logout
          </Button>
          <Button 
            onClick={extendSession}
          >
            Extend Session
          </Button>
        </div>
      </div>
    </div>
  )
}