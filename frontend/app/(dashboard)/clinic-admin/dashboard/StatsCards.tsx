"use client";

import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Calendar, DollarSign, Package, AlertTriangle, UserCheck, TrendingUp, TrendingDown } from "lucide-react";
import type { DashboardStats } from "./types";
import { chartTheme } from "./chartTheme";

interface StatsCardsProps {
  stats: DashboardStats;
  isLoading?: boolean;
}

export const StatsCards: React.FC<StatsCardsProps> = ({ stats, isLoading }) => {
  const statsConfig = [
    {
      title: "Total Staff",
      value: stats.totalStaff,
      description: "Active staff members",
      icon: Users,
      color: chartTheme.colors.primary,
      bgGradient: "bg-gradient-to-br from-blue-500 to-blue-600",
      bgLight: "bg-blue-50",
      trend: "+2.5%",
      trendIcon: TrendingUp,
      trendColor: "text-green-600",
    },
    {
      title: "Today's Appointments",
      value: stats.totalAppointments,
      description: "Scheduled for today",
      icon: Calendar,
      color: chartTheme.colors.success,
      bgGradient: "bg-gradient-to-br from-emerald-500 to-emerald-600",
      bgLight: "bg-emerald-50",
      trend: "+12%",
      trendIcon: TrendingUp,
      trendColor: "text-green-600",
    },
    {
      title: "Total Patients",
      value: stats.totalPatients,
      description: "Registered patients",
      icon: UserCheck,
      color: chartTheme.colors.purple,
      bgGradient: "bg-gradient-to-br from-purple-500 to-purple-600",
      bgLight: "bg-purple-50",
      trend: "+8.1%",
      trendIcon: TrendingUp,
      trendColor: "text-green-600",
    },
    {
      title: "Monthly Revenue",
      value: `$${stats.totalRevenue.toLocaleString()}`,
      description: "This month's earnings",
      icon: DollarSign,
      color: chartTheme.colors.success,
      bgGradient: "bg-gradient-to-br from-green-500 to-green-600",
      bgLight: "bg-green-50",
      trend: "+15.3%",
      trendIcon: TrendingUp,
      trendColor: "text-green-600",
    },
    {
      title: "Inventory Value",
      value: `$${stats.totalInventoryValue.toLocaleString()}`,
      description: "Total stock value",
      icon: Package,
      color: chartTheme.colors.orange,
      bgGradient: "bg-gradient-to-br from-orange-500 to-orange-600",
      bgLight: "bg-orange-50",
      trend: "-2.1%",
      trendIcon: TrendingDown,
      trendColor: "text-red-600",
    },
    {
      title: "Critical Alerts",
      value: stats.criticalAlerts,
      description: "Require attention",
      icon: AlertTriangle,
      color: chartTheme.colors.danger,
      bgGradient: "bg-gradient-to-br from-red-500 to-red-600",
      bgLight: "bg-red-50",
      trend: stats.criticalAlerts > 0 ? "!" : "✓",
      trendIcon: stats.criticalAlerts > 0 ? AlertTriangle : UserCheck,
      trendColor: stats.criticalAlerts > 0 ? "text-red-600" : "text-green-600",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="animate-pulse border-0 shadow-lg bg-gradient-to-br from-gray-50 to-gray-100">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-gray-300 rounded-full w-24 animate-pulse"></div>
              <div className="h-12 w-12 bg-gray-300 rounded-full animate-pulse"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-300 rounded-full w-20 mb-2 animate-pulse"></div>
              <div className="h-4 bg-gray-300 rounded-full w-32 mb-2 animate-pulse"></div>
              <div className="h-3 bg-gray-300 rounded-full w-16 animate-pulse"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {statsConfig.map((stat, index) => {
        const Icon = stat.icon;
        const TrendIcon = stat.trendIcon;
        return (
          <Card 
            key={index} 
            className="group relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 bg-white"
          >
            {/* Background gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-white to-gray-50 opacity-60"></div>
            
            {/* Main content */}
            <div className="relative z-10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-gray-700 group-hover:text-gray-900 transition-colors">
                  {stat.title}
                </CardTitle>
                <div className={`p-3 rounded-2xl ${stat.bgGradient} shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
              </CardHeader>

              <CardContent className="space-y-2">
                <div className="flex items-end justify-between">
                  <div className="text-3xl font-bold text-gray-900 group-hover:text-gray-800 transition-colors">
                    {stat.value}
                  </div>
                  <div className={`flex items-center space-x-1 text-sm font-medium ${stat.trendColor}`}>
                    <TrendIcon className="h-4 w-4" />
                    <span>{stat.trend}</span>
                  </div>
                </div>
                
                <CardDescription className="text-sm text-gray-600 group-hover:text-gray-700 transition-colors">
                  {stat.description}
                </CardDescription>

                {/* Progress bar indicator */}
                <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className={`h-full ${stat.bgGradient} rounded-full transition-all duration-1000 ease-out`}
                    style={{ 
                      width: index % 2 === 0 ? '75%' : '60%',
                      animation: 'slideIn 1.5s ease-out'
                    }}
                  ></div>
                </div>
              </CardContent>
            </div>

            {/* Hover effect accent */}
            <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gray-200 to-transparent group-hover:via-gray-400 transition-all duration-300"></div>
          </Card>
        );
      })}
      
      <style jsx>{`
        @keyframes slideIn {
          from { width: 0%; }
          to { width: 75%; }
        }
      `}</style>
    </div>
  );
};