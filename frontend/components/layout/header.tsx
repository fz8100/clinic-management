'use client'

import React from 'react'
import { Bell, Menu, Search, LogOut, User, Settings, X, Check, AlertTriangle, Package, Calendar, FileText, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { toggleSidebar } from '@/store/slices/uiSlice'
import { selectCurrentUser, selectUserClinic } from '@/store/slices/authSlice'
import { useLogoutMutation } from '@/store/api/authApi'
import { logout } from '@/store/slices/authSlice'
import { useGetAlertsQuery, useMarkAlertAsReadMutation, useClearAllAlertsMutation, useDismissAlertMutation } from '@/store/api/alertsApi'
import { useRouter } from 'next/navigation'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export const Header: React.FC = () => {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const user = useAppSelector(selectCurrentUser)
  const clinicId = useAppSelector(selectUserClinic)
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation()
  
  // Real notifications from API
  const { data: alertsData, isLoading: isLoadingAlerts } = useGetAlertsQuery(
    { clinicId: clinicId || "", onlyUnread: true },
    { skip: !clinicId, pollingInterval: 30000 } // Poll every 30 seconds
  )
  const [markAlertAsRead] = useMarkAlertAsReadMutation()
  const [clearAllAlerts] = useClearAllAlertsMutation()
  const [dismissAlert] = useDismissAlertMutation()

  const unreadAlerts = alertsData?.alerts?.filter(alert => !alert.isRead) || []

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

  const handleAlertClick = async (alert: any) => {
    // Mark as read
    if (!alert.isRead) {
      try {
        await markAlertAsRead({ alertId: alert.alertId })
      } catch (error) {
        console.error('Failed to mark alert as read:', error)
      }
    }
    // Navigate to action URL
    if (alert.actionUrl) {
      router.push(alert.actionUrl)
    }
  }

  const handleClearAllNotifications = async () => {
    try {
      await clearAllAlerts({ clinicId })
    } catch (error) {
      console.error('Failed to clear notifications:', error)
    }
  }

  const handleDismissAlert = async (alertId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await dismissAlert({ alertId })
    } catch (error) {
      console.error('Failed to dismiss alert:', error)
    }
  }

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'inventory':
        return <Package className="h-4 w-4" />
      case 'appointments':
        return <Calendar className="h-4 w-4" />
      case 'financial':
        return <FileText className="h-4 w-4" />
      default:
        return <AlertTriangle className="h-4 w-4" />
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200'
      case 'warning':
        return 'text-orange-600 bg-orange-50 border-orange-200'
      default:
        return 'text-blue-600 bg-blue-50 border-blue-200'
    }
  }

  if (!user) return null

  return (
    <header className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center px-4 gap-4">
        {/* Menu Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => dispatch(toggleSidebar())}
          className="md:inline-flex"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Search */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search patients, appointments..."
              className="pl-10 bg-muted/50"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Session timer - HIPAA compliance */}
          <div className="hidden md:flex items-center text-xs text-muted-foreground bg-muted px-3 py-1 rounded-md">
            <span className="w-2 h-2 bg-success-500 rounded-full mr-2 animate-pulse"></span>
            Session Active
          </div>

          {/* Notifications */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5" />
                {unreadAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center">
                    {unreadAlerts.length > 9 ? '9+' : unreadAlerts.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96" align="end">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Notifications</h4>
                  {unreadAlerts.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearAllNotifications}
                      className="h-8 px-2 text-xs"
                    >
                      <Check className="h-3 w-3 mr-1" />
                      Clear All
                    </Button>
                  )}
                </div>
                
                {isLoadingAlerts ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                    <span className="ml-2 text-sm text-muted-foreground">Loading...</span>
                  </div>
                ) : unreadAlerts.length === 0 ? (
                  <div className="text-center py-8">
                    <Bell className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No new notifications</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {unreadAlerts.slice(0, 8).map((alert) => (
                      <div
                        key={alert.alertId}
                        className={`relative p-3 rounded-lg border cursor-pointer hover:shadow-sm transition-all ${getSeverityColor(alert.severity)}`}
                        onClick={() => handleAlertClick(alert)}
                      >
                        <div className="flex items-start space-x-3">
                          <div className={`flex-shrink-0 ${getSeverityColor(alert.severity).split(' ')[0]}`}>
                            {getAlertIcon(alert.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <h5 className="text-sm font-medium truncate pr-2">{alert.title}</h5>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 hover:bg-white/50"
                                onClick={(e) => handleDismissAlert(alert.alertId, e)}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                            <p className="text-xs mt-1 leading-relaxed">
                              {alert.description}
                            </p>
                            <div className="flex items-center justify-between mt-2">
                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                alert.severity === 'critical' ? 'bg-red-100 text-red-700' :
                                alert.severity === 'warning' ? 'bg-orange-100 text-orange-700' :
                                'bg-blue-100 text-blue-700'
                              }`}>
                                {alert.severity.toUpperCase()}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {new Date(alert.createdAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            </div>
                            {alert.actionText && (
                              <div className="mt-2">
                                <span className="text-xs text-primary hover:underline font-medium">
                                  {alert.actionText} →
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {unreadAlerts.length > 8 && (
                      <div className="text-center py-2">
                        <p className="text-xs text-muted-foreground">
                          +{unreadAlerts.length - 8} more notifications
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                  <span className="text-xs font-medium text-primary-foreground">
                    {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{user.firstName} {user.lastName}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {user.role.replace('_', ' ')}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/dashboard/profile')}>
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Settings className="mr-2 h-4 w-4" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="text-destructive focus:text-destructive"
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}