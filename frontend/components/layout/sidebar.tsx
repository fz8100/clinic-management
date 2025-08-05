"use client";

import React from "react";
import { usePathname } from "next/navigation";
import OptimizedLink from "@/components/navigation/OptimizedLink";
import { PrefetchTrigger } from "@/components/optimization/DataPrefetcher";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { selectCurrentUser, selectUserRole } from "@/store/slices/authSlice";
import { selectSidebarCollapsed, selectMobileSidebarOpen, setMobileSidebarOpen } from "@/store/slices/uiSlice";
import {
  HomeIcon,
  CalendarIcon,
  UsersIcon,
  UserIcon,
  CubeIcon,
  DocumentTextIcon,
  CreditCardIcon,
  ArrowTrendingDownIcon,
  ChatBubbleLeftRightIcon,
  CogIcon,
  QuestionMarkCircleIcon,
  ClipboardDocumentCheckIcon,
} from "@heroicons/react/24/outline";
import { Stethoscope, Sparkles } from "lucide-react";
import type { NavigationItem } from "./types";
import { designSystem, getColorScheme } from "@/lib/designSystem";

const navigationItems: NavigationItem[] = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: HomeIcon,
    roles: ["super_admin", "clinic_admin", "staff", "patient"],
  },
  {
    name: "Appointments",
    href: "/clinic-admin/appointments",
    icon: CalendarIcon,
    roles: ["clinic_admin"],
    permissions: ["appointments:read", "appointments:write"],
  },
  {
    name: "Staff",
    href: "/clinic-admin/staff",
    icon: UsersIcon,
    roles: ["super_admin", "clinic_admin"],
  },
  {
    name: "Patients",
    href: "/clinic-admin/patients",
    icon: UserIcon,
    roles: ["super_admin", "clinic_admin"],
    permissions: ["patients:read", "patients:write"],
  },
  {
    name: "Inventory",
    href: "/clinic-admin/inventory",
    icon: CubeIcon,
    roles: ["super_admin", "clinic_admin"],
    permissions: ["inventory:read", "inventory:write"],
  },
  {
    name: "Invoices",
    href: "/clinic-admin/invoices",
    icon: DocumentTextIcon,
    roles: ["super_admin", "clinic_admin"],
    permissions: ["invoices:read", "invoices:write", "invoices:complete"],
  },
  {
    name: "Payments",
    href: "/clinic-admin/payments",
    icon: CreditCardIcon,
    roles: ["super_admin", "clinic_admin"],
    permissions: ["payments:read", "payments:write", "payments:complete"],
  },
  {
    name: "Expenses",
    href: "/clinic-admin/expenses",
    icon: ArrowTrendingDownIcon,
    roles: ["super_admin", "clinic_admin"],
    permissions: ["expenses:read", "expenses:write"],
  },
  {
    name: "Communications",
    href: "/clinic-admin/communications",
    icon: ChatBubbleLeftRightIcon,
    roles: ["super_admin", "clinic_admin"],
  },
  {
    name: "My Availability",
    href: "/staff/availability",
    icon: CalendarIcon,
    roles: ["staff"],
  },
  {
    name: "My Appointments",
    href: "/staff/appointments",
    icon: ClipboardDocumentCheckIcon,
    roles: ["staff"],
  },
  {
    name: "My Patients",
    href: "/staff/patients",
    icon: UserIcon,
    roles: ["staff"],
  },

  {
    name: "My Appointments",
    href: "/patient/appointments",
    icon: CalendarIcon,
    roles: ["patient"],
  },
];

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const isCollapsed = useAppSelector(selectSidebarCollapsed);
  const isMobileOpen = useAppSelector(selectMobileSidebarOpen);
  const filteredItems = navigationItems.filter((item) => {
    if (!userRole) return false;
    
    // Check role-based access
    if (item.roles.includes(userRole)) {
      return true;
    }
    
    // Check permission-based access for staff users
    if (userRole === 'staff' && item.permissions && user?.permissions) {
      return item.permissions.some(permission => user.permissions.includes(permission));
    }
    
    return false;
  });

  const handleMobileLinkClick = () => {
    dispatch(setMobileSidebarOpen(false));
  };

  if (!user) return null;

  return (
    <>
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => dispatch(setMobileSidebarOpen(false))}
        />
      )}
      
      <aside
        className={cn(
          "bg-gradient-to-b from-white to-gray-50/50 border-r border-gray-200/50 flex flex-col transition-all duration-300 h-screen shadow-xl",
          // Desktop behavior - always visible, positioned relative
          "lg:relative lg:translate-x-0",
          isCollapsed ? "lg:w-16" : "lg:w-72",
          // Mobile behavior - fixed positioning, controlled by state
          "fixed left-0 top-0 z-50 w-80 lg:w-auto",
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
      {/* Modern Logo/Brand */}
      <div className="relative p-4 border-b border-gray-200/50">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 opacity-5 rounded-t-lg"></div>
        <div className="relative flex items-center">
          <div className="flex items-center justify-center h-12 w-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl text-white font-bold text-xl shadow-lg">
            <Stethoscope className="h-7 w-7" />
          </div>
          {!isCollapsed && (
            <div className="ml-4">
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                ClinicCare
              </h1>
              <p className="text-sm text-gray-600 font-medium">Management System</p>
            </div>
          )}
        </div>
      </div>

      {/* Modern User Info */}
      <div className="p-4 mt-2">
        <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl border border-gray-200/50 shadow-sm p-4 hover:shadow-md transition-all duration-300">
          <div className="flex items-center">
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                {user.firstName.charAt(0)}{user.lastName.charAt(0)}
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-gradient-to-br from-emerald-400 to-emerald-500 rounded-full border-2 border-white shadow-sm">
                <Sparkles className="h-2 w-2 text-white m-0.5" />
              </div>
            </div>
            {!isCollapsed && (
              <div className="ml-4 flex-1">
                <p className="font-bold text-gray-900 text-sm">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-gray-600 font-medium bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {user.role === "clinic_admin"
                    ? "Clinic Administrator"
                    : user.role.replace("_", " ").charAt(0).toUpperCase() +
                      user.role.replace("_", " ").slice(1)}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modern Navigation */}
      <nav className="flex-1 px-4 py-2 space-y-3 overflow-y-auto custom-scrollbar">
        {filteredItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");

          // Get page name for prefetching
          const pageName = item.href.split('/').pop() || item.href.split('/')[item.href.split('/').length - 2] || '';
          
          return (
            <PrefetchTrigger key={item.name} page={pageName}>
              <OptimizedLink
                href={item.href}
                className={cn(
                  "group relative flex items-center px-4 py-3 rounded-2xl font-medium transition-all duration-300",
                  isActive 
                    ? "text-white bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg shadow-blue-500/25 scale-105"
                    : "text-gray-700 hover:text-gray-900 hover:bg-gradient-to-br hover:from-gray-50 hover:to-gray-100 hover:shadow-md hover:scale-105",
                  isCollapsed && "justify-center px-3"
                )}
                showLoader={false}
                prefetch={true}
                onClick={handleMobileLinkClick}
              >
              {/* Active indicator */}
              {isActive && !isCollapsed && (
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-8 bg-white rounded-r-full shadow-sm"></div>
              )}
              
              {/* Icon */}
              <div className={cn(
                "flex items-center justify-center w-5 h-5",
                isActive ? "text-white" : "text-gray-600 group-hover:text-gray-800"
              )}>
                <item.icon className="w-full h-full" />
              </div>
              
              {/* Label */}
              {!isCollapsed && (
                <span className="ml-4 text-sm font-semibold">
                  {item.name}
                </span>
              )}
              
              {/* Hover effect */}
              {!isActive && (
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              )}
              </OptimizedLink>
            </PrefetchTrigger>
          );
        })}
      </nav>

      {/* Modern Bottom Navigation */}
      <div className="px-4 py-4 border-t border-gray-200/50 bg-gradient-to-r from-gray-50/50 to-white">
        <div className="space-y-2">
          <OptimizedLink
            href="/settings"
            className={cn(
              "group relative flex items-center px-4 py-3 rounded-2xl font-medium transition-all duration-300 text-gray-700 hover:text-gray-900 hover:bg-gradient-to-br hover:from-gray-50 hover:to-gray-100 hover:shadow-md hover:scale-105",
              isCollapsed && "justify-center px-3"
            )}
            showLoader={false}
            prefetch={true}
            onClick={handleMobileLinkClick}
          >
            {/* Icon */}
            <div className={cn(
              "flex items-center justify-center w-5 h-5 text-gray-600 group-hover:text-gray-800"
            )}>
              <CogIcon className="w-full h-full" />
            </div>
            
            {/* Label */}
            {!isCollapsed && (
              <span className="ml-4 text-sm font-semibold">
                Settings
              </span>
            )}
            
            {/* Hover effect */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </OptimizedLink>
          
          <OptimizedLink
            href="/help"
            className={cn(
              "group relative flex items-center px-4 py-3 rounded-2xl font-medium transition-all duration-300 text-gray-700 hover:text-gray-900 hover:bg-gradient-to-br hover:from-gray-50 hover:to-gray-100 hover:shadow-md hover:scale-105",
              isCollapsed && "justify-center px-3"
            )}
            showLoader={false}
            prefetch={true}
            onClick={handleMobileLinkClick}
          >
            {/* Icon */}
            <div className={cn(
              "flex items-center justify-center w-5 h-5 text-gray-600 group-hover:text-gray-800"
            )}>
              <QuestionMarkCircleIcon className="w-full h-full" />
            </div>
            
            {/* Label */}
            {!isCollapsed && (
              <span className="ml-4 text-sm font-semibold">
                Help & Support
              </span>
            )}
            
            {/* Hover effect */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </OptimizedLink>
        </div>
      </div>
    </aside>
    </>
  );
};
