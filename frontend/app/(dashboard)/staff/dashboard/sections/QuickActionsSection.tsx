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
import { ModernSectionCard, ModernActionCard } from "@/components/ui/modern/ModernComponents";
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
      <div className="grid grid-cols-2 gap-3">
        {quickActions.map((action) => (
          <ModernActionCard
            key={action.id}
            title={action.title}
            description={action.description}
            icon={action.icon}
            variant={action.variant}
            onClick={action.onClick}
          />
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