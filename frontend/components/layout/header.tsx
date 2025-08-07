'use client'

import React from 'react'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { toggleSidebar, toggleMobileSidebar } from '@/store/slices/uiSlice'
import { selectCurrentUser, selectUserClinic } from '@/store/slices/authSlice'
import { useLogoutMutation } from '@/store/api/authApi'
import { logout } from '@/store/slices/authSlice'
import { useGetAlertsQuery, useMarkAlertAsReadMutation, useClearAllAlertsMutation, useDismissAlertMutation } from '@/store/api/alertsApi'
import { useRouter } from 'next/navigation'
import ProfileAvatar from '@/components/ui/ProfileAvatar'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useTranslation } from '@/hooks/useTranslation'
import { usePortalDropdown } from '@/hooks/usePortalDropdown'
import PortalDropdown, { DropdownSection, DropdownItem } from '@/components/ui/PortalDropdown'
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
  const { t } = useTranslation()
  const user = useAppSelector(selectCurrentUser)
  const clinicId = useAppSelector(selectUserClinic)
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation()
  
  // Optimized dropdown hooks
  const notifications = usePortalDropdown({ closeOnScroll: true })
  const profile = usePortalDropdown()
  
  // Real notifications from API - cached for 5 minutes
  const { data: alertsData, isLoading: isLoadingAlerts } = useGetAlertsQuery(
    { clinicId: clinicId || "", onlyUnread: true },
    { skip: !clinicId } // Remove polling, rely on 5-minute cache and inventory invalidation
  )
  const [markAlertAsRead] = useMarkAlertAsReadMutation()
  const [clearAllAlerts] = useClearAllAlertsMutation()
  const [dismissAlert] = useDismissAlertMutation()

  const unreadAlerts = alertsData?.alerts?.filter(alert => !alert.isRead) || []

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
            placeholder={t('COMMON.SEARCH')}
            type="text"
          />
        </div>
      </div>
      <div className="flex items-center space-x-2 sm:space-x-4">
        {/* Language switcher */}
        <LanguageSwitcher variant="dropdown" className="hidden md:block" />
        
        {/* Session indicator - hidden on small screens */}
        <div className="hidden sm:flex items-center bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200/60 text-green-700 px-3 py-2 rounded-xl text-sm font-medium shadow-sm">
          <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
          <span className="hidden md:inline">{t('HEADER.SESSION_ACTIVE')}</span>
          <span className="sm:inline md:hidden">{t('HEADER.ACTIVE')}</span>
        </div>
        
        <div className="relative">
          <button 
            ref={notifications.triggerRef}
            className="relative text-gray-600 hover:text-gray-800 hover:bg-gray-100 p-2.5 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            onClick={notifications.toggle}
          >
            <Bell className="h-5 w-5" />
            {unreadAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs rounded-full flex items-center justify-center font-semibold shadow-lg">
                {unreadAlerts.length > 9 ? '9+' : unreadAlerts.length}
              </span>
            )}
          </button>
          
          {/* Optimized Notifications Dropdown */}
          <PortalDropdown
            isOpen={notifications.isOpen}
            position={notifications.position}
            width="320px"
            maxHeight="400px"
            ref={notifications.dropdownRef}
          >
            <DropdownSection>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 text-base">{t('HEADER.NOTIFICATIONS')}</h3>
                <div className="flex items-center gap-2">
                  {unreadAlerts.length > 0 && (
                    <button
                      onClick={handleClearAllNotifications}
                      className="text-sm text-cyan-600 hover:text-cyan-700 font-medium px-2 py-1 rounded-md hover:bg-cyan-50 transition-colors"
                    >
                      {t('HEADER.CLEAR_ALL')}
                    </button>
                  )}
                  <button
                    onClick={notifications.close}
                    className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </DropdownSection>
            
            <div className="max-h-96 overflow-y-auto">
              {unreadAlerts.length === 0 ? (
                <div className="p-8 text-gray-500 text-center">
                  <Bell className="h-8 w-8 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm">{t('HEADER.NO_NOTIFICATIONS')}</p>
                </div>
              ) : (
                unreadAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-4 border-b border-gray-100/60 hover:bg-gray-50/80 cursor-pointer transition-colors group last:border-b-0"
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
          </PortalDropdown>
        </div>
        <div className="relative">
          <button
            ref={profile.triggerRef}
            className="hover:ring-2 hover:ring-cyan-500/20 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 rounded-full transition-all duration-200"
            onClick={profile.toggle}
          >
            <ProfileAvatar
              user={user}
              size="md"
              showOnlineStatus={true}
            />
          </button>
          
          {/* Optimized Profile Dropdown */}
          <PortalDropdown
            isOpen={profile.isOpen}
            position={profile.position}
            width="256px"
            ref={profile.dropdownRef}
          >
            <DropdownSection>
              <div className="flex items-center space-x-3">
                <ProfileAvatar
                  user={user}
                  size="lg"
                />
                <div>
                  <p className="font-semibold text-gray-900 text-base">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-sm text-gray-600">
                    {user.role === "clinic_admin"
                      ? t('HEADER.CLINIC_ADMIN')
                      : user.role.replace("_", " ").charAt(0).toUpperCase() +
                        user.role.replace("_", " ").slice(1)}
                  </p>
                </div>
              </div>
            </DropdownSection>

            <DropdownSection padding={false}>
              <DropdownItem
                onClick={() => {
                  profile.close()
                  router.push('/profile')
                }}
                icon={<User className="h-4 w-4 text-gray-600 group-hover:text-cyan-600 transition-colors" />}
              >
                {t('HEADER.MY_PROFILE')}
              </DropdownItem>

              <DropdownItem
                onClick={() => {
                  profile.close()
                  router.push('/settings')
                }}
                icon={<Settings className="h-4 w-4 text-gray-600 group-hover:text-cyan-600 transition-colors" />}
              >
                {t('HEADER.SETTINGS')}
              </DropdownItem>

              <hr className="my-2 border-gray-200/60" />

              <DropdownItem
                onClick={() => {
                  profile.close()
                  handleLogout()
                }}
                disabled={isLoggingOut}
                variant="danger"
                icon={<LogOut className="h-4 w-4 text-red-600 group-hover:text-red-700 transition-colors disabled:text-gray-400" />}
              >
                {isLoggingOut ? t('COMMON.LOADING') : t('AUTH.SIGN_OUT')}
              </DropdownItem>
            </DropdownSection>
          </PortalDropdown>
        </div>
      </div>
    </header>
  )
}