'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAppSelector } from '@/hooks/redux'
import { selectCurrentUser, selectUserRole } from '@/store/slices/authSlice'
import { selectSidebarCollapsed } from '@/store/slices/uiSlice'
import {
  LayoutDashboard,
  Users,
  Calendar,
  UserCheck,
  Package,
  FileText,
  CreditCard,
  TrendingDown,
  MessageSquare,
  Settings,
  HelpCircle,
  Activity,
  Stethoscope,
  Building2,
  Shield
} from 'lucide-react'

interface NavigationItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  roles: string[]
  badge?: string
}

const navigationItems: NavigationItem[] = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['super_admin', 'clinic_admin', 'staff', 'patient']
  },
  // Super Admin only
  {
    name: 'System Overview',
    href: '/admin/system',
    icon: Shield,
    roles: ['super_admin']
  },
  {
    name: 'All Clinics',
    href: '/admin/clinics',
    icon: Building2,
    roles: ['super_admin']
  },
  // Admin features
  {
    name: 'Appointments',
    href: '/dashboard/clinic-admin/appointments',
    icon: Calendar,
    roles: ['clinic_admin']
  },
  {
    name: 'Staff',
    href: '/dashboard/clinic-admin/staff',
    icon: UserCheck,
    roles: ['super_admin', 'clinic_admin']
  },
  {
    name: 'Patients',
    href: '/dashboard/clinic-admin/patients',
    icon: Users,
    roles: ['super_admin', 'clinic_admin']
  },
  {
    name: 'My Patients',
    href: '/dashboard/staff/patients',
    icon: Users,
    roles: ['staff']
  },
  {
    name: 'Inventory',
    href: '/dashboard/clinic-admin/inventory',
    icon: Package,
    roles: ['super_admin', 'clinic_admin']
  },
  {
    name: 'Invoices',
    href: '/dashboard/clinic-admin/invoices',
    icon: FileText,
    roles: ['super_admin', 'clinic_admin']
  },
  {
    name: 'Payments',
    href: '/dashboard/clinic-admin/payments',
    icon: CreditCard,
    roles: ['super_admin', 'clinic_admin']
  },
  {
    name: 'Expenses',
    href: '/dashboard/clinic-admin/expenses',
    icon: TrendingDown,
    roles: ['super_admin', 'clinic_admin']
  },
  {
    name: 'Communications',
    href: '/dashboard/clinic-admin/communications',
    icon: MessageSquare,
    roles: ['super_admin', 'clinic_admin']
  },
  // Staff features
  {
    name: 'My Appointments',
    href: '/dashboard/staff/appointments',
    icon: Calendar,
    roles: ['staff']
  },
  {
    name: 'My Availability',
    href: '/dashboard/staff/availability',
    icon: Activity,
    roles: ['staff']
  },
  // Super Admin features
  {
    name: 'All Appointments',
    href: '/dashboard/super-admin/appointments',
    icon: Calendar,
    roles: ['super_admin']
  },
  // Patient features
  {
    name: 'My Appointments',
    href: '/dashboard/patient/appointments',
    icon: Calendar,
    roles: ['patient']
  },
  // Settings and help for all
  {
    name: 'Settings',
    href: '/dashboard/settings',
    icon: Settings,
    roles: ['super_admin', 'clinic_admin', 'staff', 'patient']
  },
  {
    name: 'Help',
    href: '/dashboard/help',
    icon: HelpCircle,
    roles: ['super_admin', 'clinic_admin', 'staff', 'patient']
  }
]

export const Sidebar: React.FC = () => {
  const pathname = usePathname()
  const userRole = useAppSelector(selectUserRole)
  const user = useAppSelector(selectCurrentUser)
  const isCollapsed = useAppSelector(selectSidebarCollapsed)

  const filteredItems = navigationItems.filter(item => 
    userRole && item.roles.includes(userRole)
  )

  if (!user) return null

  return (
    <div className={cn(
      "flex flex-col bg-card border-r border-border h-full transition-all duration-300",
      isCollapsed ? "w-16" : "w-64"
    )}>
      {/* Logo/Brand */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-cyan-500 rounded-md flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-white" />
          </div>
          {!isCollapsed && (
            <div>
              <h1 className="text-lg font-semibold text-foreground">ClinicCare</h1>
              <p className="text-xs text-muted-foreground">Management System</p>
            </div>
          )}
        </div>
      </div>

      {/* User info */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <span className="text-xs font-medium text-primary-foreground">
              {user.firstName.charAt(0)}{user.lastName.charAt(0)}
            </span>
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground truncate">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-muted-foreground capitalize">
                {user.role.replace('_', ' ')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {filteredItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          const Icon = item.icon

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent",
                isCollapsed && "justify-center"
              )}
            >
              <Icon className={cn("w-5 h-5", isCollapsed ? "" : "flex-shrink-0")} />
              {!isCollapsed && (
                <span className="truncate">{item.name}</span>
              )}
              {!isCollapsed && item.badge && (
                <span className="ml-auto bg-medical-100 text-medical-800 text-xs px-2 py-1 rounded-full">
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* HIPAA Compliance notice */}
      {!isCollapsed && (
        <div className="p-4 border-t border-border">
          <div className="bg-cyan-50 border border-cyan-200 rounded-md p-3">
            <div className="flex items-start space-x-2">
              <Shield className="w-4 h-4 text-cyan-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-medium text-cyan-800">HIPAA Compliant</p>
                <p className="text-xs text-cyan-600 mt-1">
                  All data is encrypted and audit logged for compliance.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}