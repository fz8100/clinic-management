"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/hooks/redux";
import { selectCurrentUser, selectUserRole } from "@/store/slices/authSlice";
import { selectSidebarCollapsed } from "@/store/slices/uiSlice";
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

interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
  badge?: string;
}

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
  },
  {
    name: "Inventory",
    href: "/clinic-admin/inventory",
    icon: CubeIcon,
    roles: ["super_admin", "clinic_admin"],
  },
  {
    name: "Invoices",
    href: "/clinic-admin/invoices",
    icon: DocumentTextIcon,
    roles: ["super_admin", "clinic_admin"],
  },
  {
    name: "Payments",
    href: "/clinic-admin/payments",
    icon: CreditCardIcon,
    roles: ["super_admin", "clinic_admin"],
  },
  {
    name: "Expenses",
    href: "/clinic-admin/expenses",
    icon: ArrowTrendingDownIcon,
    roles: ["super_admin", "clinic_admin"],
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
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const isCollapsed = useAppSelector(selectSidebarCollapsed);
  const filteredItems = navigationItems.filter(
    (item) => userRole && item.roles.includes(userRole)
  );

  if (!user) return null;

  return (
    <aside
      className={cn(
        "bg-white border-r border-gray-200 flex flex-col transition-all duration-300 h-screen",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo/Brand */}
      <div className="flex items-center p-4 border-b border-gray-200">
        <div className="flex items-center justify-center h-12 w-12 bg-blue-500 rounded-full text-white font-bold text-xl">
          CC
        </div>
        {!isCollapsed && (
          <div className="ml-3">
            <h1 className="text-lg font-bold text-gray-800">ClinicCare</h1>
            <p className="text-sm text-gray-500">Management System</p>
          </div>
        )}
      </div>

      {/* User info */}
      <div className="flex items-center p-4 mt-4">
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
          {user.firstName.charAt(0)}
          {user.lastName.charAt(0)}
        </div>
        {!isCollapsed && (
          <div className="ml-3">
            <p className="font-semibold text-gray-800">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-sm text-gray-500">
              {user.role === "clinic_admin"
                ? "Clinic Admin"
                : user.role.replace("_", " ").charAt(0).toUpperCase() +
                  user.role.replace("_", " ").slice(1)}
            </p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-2 space-y-2 overflow-y-auto custom-scrollbar">
        {filteredItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center px-4 py-2 rounded-md text-gray-700 hover:bg-gray-100",
                isActive && "text-white bg-blue-600",
                isCollapsed && "justify-center"
              )}
              title={isCollapsed ? item.name : undefined}
            >
              <item.icon className="h-5 w-5" />
              {!isCollapsed && <span className="ml-3">{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom navigation */}
      <div className="px-4 py-2 border-t border-gray-200">
        <Link
          href="/settings"
          className={cn(
            "flex items-center px-4 py-2 text-gray-700 rounded-md hover:bg-gray-100",
            isCollapsed && "justify-center"
          )}
          title={isCollapsed ? "Settings" : undefined}
        >
          <CogIcon className="h-5 w-5" />
          {!isCollapsed && <span className="ml-3">Settings</span>}
        </Link>
        <Link
          href="/help"
          className={cn(
            "flex items-center px-4 py-2 text-gray-700 rounded-md hover:bg-gray-100",
            isCollapsed && "justify-center"
          )}
          title={isCollapsed ? "Help" : undefined}
        >
          <QuestionMarkCircleIcon className="h-5 w-5" />
          {!isCollapsed && <span className="ml-3">Help</span>}
        </Link>
      </div>
    </aside>
  );
};
