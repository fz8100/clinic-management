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
  Menu,
  Search,
  Power,
  Bell,
  User,
  Settings,
  LogOut,
  CheckCircle,
  AlertTriangle,
  Info,
  X
} from 'lucide-react'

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
    <header className="bg-white/80 backdrop-blur-md border-b border-gray-200/60 flex items-center justify-between px-6 py-4 flex-shrink-0 shadow-sm">
      <div className="flex items-center">
        {/* Mobile menu button */}
        <button 
          className="text-gray-600 hover:text-gray-800 hover:bg-gray-100 p-2 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 lg:hidden"
          onClick={() => dispatch(toggleMobileSidebar())}
        >
          <Menu className="h-5 w-5" />
        </button>
        
        {/* Desktop sidebar toggle */}
        <button 
          className="text-gray-600 hover:text-gray-800 hover:bg-gray-100 p-2 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 hidden lg:block"
          onClick={() => dispatch(toggleSidebar())}
        >
          <Menu className="h-5 w-5" />
        </button>
        
        {/* Search bar - responsive */}
        <div className="relative ml-4">
          <div className="absolute left-3 top-1/2 -translate-y-1/2">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input 
            className="bg-gray-50/80 backdrop-blur-sm border border-gray-200/60 rounded-xl py-2.5 pl-10 pr-4 w-48 sm:w-64 md:w-80 lg:w-96 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:bg-white focus:border-cyan-300 transition-all duration-200 text-gray-700 placeholder-gray-500" 
            placeholder="Search patients, appointments..." 
            type="text"
          />
        </div>
      </div>
      <div className="flex items-center space-x-2 sm:space-x-4">
        {/* Session indicator - hidden on small screens */}
        <div className="hidden sm:flex items-center bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200/60 text-green-700 px-3 py-2 rounded-xl text-sm font-medium shadow-sm">
          <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
          <span className="hidden md:inline">Session Active</span>
          <span className="sm:inline md:hidden">Active</span>
        </div>
        
        <div className="relative" ref={notificationRef}>
          <button 
            className="relative text-gray-600 hover:text-gray-800 hover:bg-gray-100 p-2.5 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell className="h-5 w-5" />
            {unreadAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs rounded-full flex items-center justify-center font-semibold shadow-lg">
                {unreadAlerts.length > 9 ? '9+' : unreadAlerts.length}
              </span>
            )}
          </button>
          
          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/60 z-50 animate-in slide-in-from-top-2 duration-200">
              <div className="p-5 border-b border-gray-200/60 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 text-base">Notifications</h3>
                <div className="flex items-center gap-2">
                  {unreadAlerts.length > 0 && (
                    <button
                      onClick={handleClearAllNotifications}
                      className="text-sm text-cyan-600 hover:text-cyan-700 font-medium px-2 py-1 rounded-md hover:bg-cyan-50 transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {unreadAlerts.length === 0 ? (
                  <div className="p-8 text-gray-500 text-center">
                    <Bell className="h-8 w-8 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm">No new notifications</p>
                  </div>
                ) : (
                  unreadAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="p-4 border-b border-gray-100/60 hover:bg-gray-50/80 cursor-pointer transition-colors group"
                      onClick={() => handleNotificationClick(alert.id)}
                    >
                      <div className="flex items-start space-x-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          alert.type === 'error' ? 'bg-red-100 text-red-600' :
                          alert.type === 'warning' ? 'bg-yellow-100 text-yellow-600' :
                          alert.type === 'success' ? 'bg-green-100 text-green-600' :
                          'bg-blue-100 text-blue-600'
                        }`}>
                          {alert.type === 'error' ? <AlertTriangle className="h-4 w-4" /> :
                           alert.type === 'warning' ? <AlertTriangle className="h-4 w-4" /> :
                           alert.type === 'success' ? <CheckCircle className="h-4 w-4" /> :
                           <Info className="h-4 w-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 text-sm group-hover:text-gray-800">{alert.title}</p>
                          <p className="text-sm text-gray-600 mt-1 line-clamp-2">{alert.message}</p>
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
            className="hover:ring-2 hover:ring-cyan-500/20 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 rounded-full transition-all duration-200"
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
            <div className="absolute right-0 mt-3 w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/60 z-50 animate-in slide-in-from-top-2 duration-200">
              <div className="p-5 border-b border-gray-200/60">
                <div className="flex items-center space-x-3">
                  <ProfileAvatar
                    userId={user.userId}
                    userType="user"
                    firstName={user.firstName}
                    lastName={user.lastName}
                    size="lg"
                  />
                  <div>
                    <p className="font-semibold text-gray-900 text-base">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-sm text-gray-600">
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
                  className="w-full text-left px-4 py-3 text-gray-700 hover:bg-gray-50/80 flex items-center space-x-3 transition-colors group"
                >
                  <div className="w-8 h-8 bg-gray-100 group-hover:bg-cyan-100 rounded-xl flex items-center justify-center transition-colors">
                    <User className="h-4 w-4 text-gray-600 group-hover:text-cyan-600 transition-colors" />
                  </div>
                  <span className="font-medium">My Profile</span>
                </button>
                <button
                  onClick={() => {
                    setShowProfileMenu(false)
                    router.push('/settings')
                  }}
                  className="w-full text-left px-4 py-3 text-gray-700 hover:bg-gray-50/80 flex items-center space-x-3 transition-colors group"
                >
                  <div className="w-8 h-8 bg-gray-100 group-hover:bg-cyan-100 rounded-xl flex items-center justify-center transition-colors">
                    <Settings className="h-4 w-4 text-gray-600 group-hover:text-cyan-600 transition-colors" />
                  </div>
                  <span className="font-medium">Settings</span>
                </button>
                <hr className="my-2 border-gray-200/60" />
                <button
                  onClick={() => {
                    setShowProfileMenu(false)
                    handleLogout()
                  }}
                  disabled={isLoggingOut}
                  className="w-full text-left px-4 py-3 text-red-600 hover:bg-red-50/80 flex items-center space-x-3 disabled:opacity-50 transition-colors group"
                >
                  <div className="w-8 h-8 bg-red-100 group-hover:bg-red-200 rounded-xl flex items-center justify-center transition-colors disabled:bg-gray-100">
                    <LogOut className="h-4 w-4 text-red-600 group-hover:text-red-700 transition-colors disabled:text-gray-400" />
                  </div>
                  <span className="font-medium">{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}