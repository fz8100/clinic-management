"use client";

import React from "react";
import { 
  Plus,
  Users,
  Calendar,
  FileText,
  Clock,
  Settings,
  MessageSquare,
  Search
} from "lucide-react";
import { ModernSectionCard } from "@/components/ui/modern/ModernComponents";
import { useTranslation } from "@/hooks/useTranslation";
import { useRouter } from "next/navigation";

export const QuickActionsSection: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();

  const quickActions = [
    {
      id: 'new-appointment',
      title: 'New Appointment',
      description: 'Schedule a new appointment',
      icon: Plus,
      variant: 'primary' as const,
      onClick: () => router.push('/appointments/new'),
    },
    {
      id: 'find-patient',
      title: 'Find Patient',
      description: 'Search patient records',
      icon: Search,
      variant: 'secondary' as const,
      onClick: () => router.push('/patients'),
    },
    {
      id: 'my-schedule',
      title: 'My Schedule',
      description: 'View your availability',
      icon: Calendar,
      variant: 'info' as const,
      onClick: () => router.push('/staff/availability'),
    },
    {
      id: 'patient-notes',
      title: 'Add Notes',
      description: 'Add treatment notes',
      icon: FileText,
      variant: 'success' as const,
      onClick: () => router.push('/staff/patients'),
    },
    {
      id: 'availability',
      title: 'Set Availability',
      description: 'Update your schedule',
      icon: Clock,
      variant: 'warning' as const,
      onClick: () => router.push('/staff/availability'),
    },
    {
      id: 'messages',
      title: 'Messages',
      description: 'Check messages',
      icon: MessageSquare,
      variant: 'neutral' as const,
      onClick: () => router.push('/communications'),
    }
  ];

  return (
    <ModernSectionCard
      title={t('DASHBOARD.QUICK_ACTIONS')}
      description={t('DASHBOARD.COMMON_TASKS')}
      icon={Settings}
      variant="secondary"
    >
      <div className="grid grid-cols-1 gap-4">
        {quickActions.map((action) => (
          <div
            key={action.id}
            onClick={action.onClick}
            className={`
              group relative p-4 rounded-xl border transition-all duration-200 cursor-pointer
              hover:shadow-lg hover:border-blue-200 bg-white
              hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50
              border-gray-200 hover:scale-[1.02]
            `}
          >
            <div className="flex items-center space-x-4">
              <div className={`
                flex-shrink-0 p-3 rounded-lg transition-colors duration-200
                ${action.variant === 'primary' ? 'bg-blue-100 text-blue-600 group-hover:bg-blue-200' :
                  action.variant === 'secondary' ? 'bg-gray-100 text-gray-600 group-hover:bg-gray-200' :
                  action.variant === 'info' ? 'bg-cyan-100 text-cyan-600 group-hover:bg-cyan-200' :
                  action.variant === 'success' ? 'bg-green-100 text-green-600 group-hover:bg-green-200' :
                  action.variant === 'warning' ? 'bg-amber-100 text-amber-600 group-hover:bg-amber-200' :
                  'bg-purple-100 text-purple-600 group-hover:bg-purple-200'
                }
              `}>
                <action.icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-gray-900 group-hover:text-blue-600 transition-colors duration-200">
                  {action.title}
                </h4>
                <p className="text-xs text-gray-500 mt-1 truncate">
                  {action.description}
                </p>
              </div>
              <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {/* Additional Quick Stats */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-blue-600">0</div>
            <div className="text-xs text-gray-500">Pending Tasks</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">0</div>
            <div className="text-xs text-gray-500">Messages</div>
          </div>
        </div>
      </div>
    </ModernSectionCard>
  );
};