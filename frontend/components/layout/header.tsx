'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { toggleSidebar, toggleMobileSidebar } from '@/store/slices/uiSlice'
import { selectCurrentUser, selectUserClinic } from '@/store/slices/authSlice'
import { useLogoutMutation } from '@/store/api/authApi'
import { logout } from '@/store/slices/authSlice'
import { useGetAlertsQuery, useMarkAlertAsReadMutation, useClearAllAlertsMutation, useDismissAlertMutation } from '@/store/api/alertsApi'
import { useRouter } from 'next/navigation'
import ProfileAvatar from '@/components/ui/ProfileAvatar'
import {
  Bars3Icon,
  MagnifyingGlassIcon,
  PowerIcon,
  BellIcon,
  UserIcon,
  CogIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline'

export const Header: React.FC = () => {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const user = useAppSelector(selectCurrentUser)
  const clinicId = useAppSelector(selectUserClinic)
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation()
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const notificationRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  
  // Real notifications from API - cached for 5 minutes
  const { data: alertsData, isLoading: isLoadingAlerts } = useGetAlertsQuery(
    { clinicId: clinicId || "", onlyUnread: true },
    { skip: !clinicId } // Remove polling, rely on 5-minute cache and inventory invalidation
  )
  const [markAlertAsRead] = useMarkAlertAsReadMutation()
  const [clearAllAlerts] = useClearAllAlertsMutation()
  const [dismissAlert] = useDismissAlertMutation()

  const unreadAlerts = alertsData?.alerts?.filter(alert => !alert.isRead) || []

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false)
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleNotificationClick = (alertId: string) => {
    markAlertAsRead({ alertId, clinicId })
  }

  const handleClearAllNotifications = () => {
    if (clinicId) {
      clearAllAlerts({ clinicId })
    }
  }

  const handleLogout = async () => {
    try {
      await logoutMutation().unwrap()
      dispatch(logout())
      window.location.href = '/auth/login'
    } catch (error) {
      console.error('Logout failed:', error)
      // Force logout even if API call fails
      dispatch(logout())
      window.location.href = '/auth/login'
    }
  }

  if (!user) return null

  return (
    <header className="bg-white border-b border-gray-200 flex items-center justify-between p-4 flex-shrink-0">
      <div className="flex items-center">
        {/* Mobile menu button */}
        <button 
          className="text-gray-500 focus:outline-none lg:hidden"
          onClick={() => dispatch(toggleMobileSidebar())}
        >
          <Bars3Icon className="h-6 w-6" />
        </button>
        
        {/* Desktop sidebar toggle */}
        <button 
          className="text-gray-500 focus:outline-none hidden lg:block"
          onClick={() => dispatch(toggleSidebar())}
        >
          <Bars3Icon className="h-5 w-5" />
        </button>
        
        {/* Search bar - responsive */}
        <div className="relative ml-4">
          <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            className="bg-gray-100 border border-gray-200 rounded-lg py-2 pl-10 pr-4 w-48 sm:w-64 md:w-80 lg:w-96 focus:outline-none focus:ring-2 focus:ring-blue-500" 
            placeholder="Search patients, appointments..." 
            type="text"
          />
        </div>
      </div>
      <div className="flex items-center space-x-3 sm:space-x-6">
        {/* Session indicator - hidden on small screens */}
        <button className="hidden sm:flex text-green-500 bg-green-100 px-3 py-1 rounded-full text-sm font-semibold items-center">
          <PowerIcon className="h-4 w-4 mr-1" />
          <span className="hidden md:inline">Session Active</span>
          <span className="sm:hidden md:hidden">Active</span>
        </button>
        <div className="relative" ref={notificationRef}>
          <button 
            className="text-gray-500 focus:outline-none hover:text-gray-700"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <BellIcon className="h-5 w-5" />
          </button>
          {unreadAlerts.length > 0 && (
            <span className="absolute -top-2 -right-2 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
              {unreadAlerts.length > 9 ? '9+' : unreadAlerts.length}
            </span>
          )}
          
          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Notifications</h3>
                {unreadAlerts.length > 0 && (
                  <button
                    onClick={handleClearAllNotifications}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <div className="max-h-96 overflow-y-auto">
                {unreadAlerts.length === 0 ? (
                  <div className="p-4 text-gray-500 text-center">
                    No new notifications
                  </div>
                ) : (
                  unreadAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                      onClick={() => handleNotificationClick(alert.id)}
                    >
                      <div className="flex items-start space-x-3">
                        <div className={`w-2 h-2 rounded-full mt-2 ${
                          alert.type === 'error' ? 'bg-red-500' :
                          alert.type === 'warning' ? 'bg-yellow-500' :
                          alert.type === 'success' ? 'bg-green-500' :
                          'bg-blue-500'
                        }`} />
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{alert.title}</p>
                          <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                          <p className="text-xs text-gray-400 mt-2">
                            {new Date(alert.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        <div className="relative" ref={profileRef}>
          <button
            className="hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-full transition-all"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
          >
            <ProfileAvatar
              userId={user.userId}
              userType="user"
              firstName={user.firstName}
              lastName={user.lastName}
              size="md"
              showOnlineStatus={true}
            />
          </button>
          
          {/* Profile Dropdown */}
          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center space-x-3">
                  <ProfileAvatar
                    userId={user.userId}
                    userType="user"
                    firstName={user.firstName}
                    lastName={user.lastName}
                    size="lg"
                  />
                  <div>
                    <p className="font-semibold text-gray-900">
{user.firstName} {user.lastName}
                    </p>
                    <p className="text-sm text-gray-500">
{user.role === "clinic_admin"
                        ? "Clinic Admin"
: user.role.replace("_", " ").charAt(0).toUpperCase() +
                          user.role.replace("_", " ").slice(1)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="py-2">
                <button
                  onClick={() => {
                    setShowProfileMenu(false)
                    router.push('/profile')
                  }}
                  className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                >
                  <UserIcon className="h-4 w-4" />
                  <span>My Profile</span>
                </button>
                <button
                  onClick={() => {
                    setShowProfileMenu(false)
                    router.push('/settings')
                  }}
                  className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                >
                  <CogIcon className="h-4 w-4" />
                  <span>Settings</span>
                </button>
                <hr className="my-2" />
                <button
                  onClick={() => {
                    setShowProfileMenu(false)
                    handleLogout()
                  }}
                  disabled={isLoggingOut}
                  className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 flex items-center space-x-2 disabled:opacity-50"
                >
                  <ArrowRightOnRectangleIcon className="h-4 w-4" />
                  <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}