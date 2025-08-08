"use client";

import React from "react";
import { 
  Calendar,
  Clock,
  User,
  ArrowRight,
  Plus
} from "lucide-react";
import { ModernSectionCard } from "@/components/ui/modern/ModernComponents";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";

interface UpcomingAppointmentsSectionProps {
  appointments: any[];
  isLoading: boolean;
}

export const UpcomingAppointmentsSection: React.FC<UpcomingAppointmentsSectionProps> = ({
  appointments,
  isLoading
}) => {
  const { t } = useTranslation();

  const sortedAppointments = appointments
    .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())
    .slice(0, 5); // Show only next 5 appointments

  const formatRelativeDate = (date: Date) => {
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === 2) return 'Day after tomorrow';
    if (diffDays <= 7) return `In ${diffDays} days`;
    return date.toLocaleDateString();
  };

  return (
    <ModernSectionCard
      title={t('DASHBOARD.UPCOMING_APPOINTMENTS')}
      description={`Next ${appointments.length} appointments`}
      icon={Calendar}
      variant="info"
      loading={isLoading}
      headerActions={
        <Button variant="outline" size="sm" className="text-xs">
          <Plus className="h-3 w-3 mr-1" />
          New
        </Button>
      }
    >
      {appointments.length === 0 ? (
        <div className="text-center py-8">
          <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t('DASHBOARD.NO_UPCOMING_APPOINTMENTS')}
          </h3>
          <p className="text-gray-500 mb-4">
            {t('DASHBOARD.SCHEDULE_NEW_APPOINTMENT')}
          </p>
          <Button variant="outline" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Schedule Appointment
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedAppointments.map((appointment, index) => {
            const appointmentDate = new Date(appointment.appointmentDate);
            const isThisWeek = (appointmentDate.getTime() - new Date().getTime()) < (7 * 24 * 60 * 60 * 1000);

            return (
              <div
                key={appointment.appointmentId}
                className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all duration-200"
              >
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      isThisWeek ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                    }`}>
                      <Calendar className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {appointment.patientName || 'Unknown Patient'}
                      </p>
                      <Badge variant="outline" className="text-xs">
                        {appointment.type}
                      </Badge>
                    </div>

                    <div className="flex items-center space-x-4 text-xs text-gray-500">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>{formatRelativeDate(appointmentDate)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>
                          {appointmentDate.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <span>• {appointment.duration} min</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {isThisWeek && (
                    <Badge variant="secondary" className="text-xs bg-blue-50 text-blue-700">
                      This Week
                    </Badge>
                  )}
                  <Button variant="ghost" size="sm" className="p-2">
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            );
          })}

          {appointments.length > 5 && (
            <div className="pt-3 border-t border-gray-200">
              <Button variant="ghost" size="sm" className="w-full text-sm text-gray-600">
                View all {appointments.length} upcoming appointments
                <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          )}
        </div>
      )}
    </ModernSectionCard>
  );
};