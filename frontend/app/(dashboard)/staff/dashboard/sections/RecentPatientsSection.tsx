"use client";

import React from "react";
import { 
  Users,
  TrendingUp,
  UserPlus,
  Activity
} from "lucide-react";
import { ModernSectionCard } from "@/components/ui/modern/ModernComponents";
import { useTranslation } from "@/hooks/useTranslation";

interface RecentPatientsSectionProps {
  totalPatients: number;
  activePatients: number;
  newThisMonth: number;
  isLoading: boolean;
}

export const RecentPatientsSection: React.FC<RecentPatientsSectionProps> = ({
  totalPatients,
  activePatients,
  newThisMonth,
  isLoading
}) => {
  const { t } = useTranslation();

  const patientStats = [
    {
      label: 'Total Patients',
      value: totalPatients,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      label: 'Active',
      value: activePatients,
      icon: Activity,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      label: 'New This Month',
      value: newThisMonth,
      icon: UserPlus,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    }
  ];

  const activePercentage = totalPatients > 0 ? Math.round((activePatients / totalPatients) * 100) : 0;

  return (
    <ModernSectionCard
      title={t('DASHBOARD.PATIENTS_OVERVIEW')}
      description={t('DASHBOARD.PATIENT_STATISTICS')}
      icon={Users}
      variant="info"
      loading={isLoading}
    >
      <div className="space-y-4">
        {/* Patient Stats Cards */}
        <div className="grid grid-cols-1 gap-3">
          {patientStats.map((stat, index) => (
            <div
              key={index}
              className="flex items-center space-x-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{stat.label}</span>
                  <span className={`text-lg font-bold ${stat.color}`}>
                    {stat.value}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Progress Bar for Active Patients */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Active Patients Rate</span>
            <span className="font-medium text-gray-900">{activePercentage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-green-400 to-green-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${activePercentage}%` }}
            />
          </div>
        </div>

        {/* Quick Insights */}
        <div className="space-y-2 pt-2 border-t border-gray-200">
          <h4 className="text-sm font-medium text-gray-900">Quick Insights</h4>
          <div className="space-y-1">
            {activePercentage >= 80 && (
              <div className="flex items-center text-green-600 text-xs">
                <TrendingUp className="h-3 w-3 mr-1" />
                High patient engagement rate
              </div>
            )}
            {newThisMonth > 0 && (
              <div className="flex items-center text-blue-600 text-xs">
                <UserPlus className="h-3 w-3 mr-1" />
                {newThisMonth} new patients this month
              </div>
            )}
            {totalPatients === 0 && (
              <div className="flex items-center text-gray-500 text-xs">
                <Users className="h-3 w-3 mr-1" />
                No patient data available yet
              </div>
            )}
          </div>
        </div>

        {/* Patient Growth Indicator */}
        {newThisMonth > 0 && (
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-3 rounded-lg border border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-900">Patient Growth</p>
                <p className="text-xs text-purple-700">This month vs. average</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-purple-800">+{newThisMonth}</p>
                <p className="text-xs text-purple-600">New patients</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModernSectionCard>
  );
};