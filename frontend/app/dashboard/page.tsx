'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAppSelector } from '@/hooks/redux'
import { selectUserRole, selectIsAuthenticated } from '@/store/slices/authSlice'

export default function DashboardRouter() {
  const router = useRouter()
  const userRole = useAppSelector(selectUserRole)
  const isAuthenticated = useAppSelector(selectIsAuthenticated)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login')
      return
    }

    // Redirect to role-specific dashboard
    switch (userRole) {
      case 'super_admin':
        router.push('/dashboard/super-admin')
        break
      case 'clinic_admin':
        router.push('/dashboard/clinic-admin')
        break
      case 'staff':
        router.push('/dashboard/staff')
        break
      case 'patient':
        router.push('/dashboard/patient')
        break
      default:
        router.push('/auth/login')
    }
  }, [isAuthenticated, userRole, router])

  // Loading state while redirecting
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">Redirecting to your dashboard...</p>
      </div>
    </div>
  )
}