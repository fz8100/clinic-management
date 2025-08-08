"use client";

import React from "react";
import { 
  Calendar,
  Clock,
  User,
  MapPin,
  Phone,
  FileText,
  CheckCircle,
  AlertCircle,
  XCircle
} from "lucide-react";
import { ModernSectionCard } from "@/components/ui/modern/ModernComponents";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";

interface TodayScheduleSectionProps {
  appointments: any[];
  isLoading: boolean;
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed':
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case 'in-progress':
      return <AlertCircle className="h-4 w-4 text-blue-500" />;
    case 'cancelled':
      return <XCircle className="h-4 w-4 text-red-500" />;
    default:
      return <Clock className="h-4 w-4 text-yellow-500" />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'in-progress':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'cancelled':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'confirmed':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    default:
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  }
};

export const TodayScheduleSection: React.FC<TodayScheduleSectionProps> = ({
  appointments,
  isLoading
}) => {
  const { t } = useTranslation();

  const sortedAppointments = appointments
    .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime());

  const currentTime = new Date();
  const nextAppointment = sortedAppointments.find(apt => 
    new Date(apt.appointmentDate) > currentTime && apt.status === 'scheduled'
  );

  return (
    <ModernSectionCard
      title={t('DASHBOARD.TODAYS_SCHEDULE')}
      description={`${appointments.length} ${t('DASHBOARD.APPOINTMENTS_TODAY')}`}
      icon={Calendar}
      variant="primary"
      loading={isLoading}
      headerActions={
        nextAppointment && (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            Next: {new Date(nextAppointment.appointmentDate).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </Badge>
        )
      }
    >
      {appointments.length === 0 ? (
        <div className="text-center py-8">
          <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t('DASHBOARD.NO_APPOINTMENTS_TODAY')}
          </h3>
          <p className="text-gray-500">
            {t('DASHBOARD.ENJOY_FREE_DAY')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedAppointments.map((appointment, index) => {
            const appointmentTime = new Date(appointment.appointmentDate);
            const isNext = appointment.appointmentId === nextAppointment?.appointmentId;
            const isPast = appointmentTime < currentTime;

            return (
              <div
                key={appointment.appointmentId}
                className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                  isNext 
                    ? 'border-blue-200 bg-blue-50 shadow-md' 
                    : isPast
                      ? 'border-gray-200 bg-gray-50 opacity-75'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(appointment.status)}
                        <span className="font-medium text-gray-900">
                          {appointmentTime.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                        {isNext && (
                          <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700">
                            NEXT
                          </Badge>
                        )}
                      </div>
                      <div className="flex-1">
                        <Badge className={`text-xs ${getStatusColor(appointment.status)}`}>
                          {appointment.status.toUpperCase().replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-900">
                          {appointment.patientName || 'Unknown Patient'}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {appointment.type || 'General Consultation'}
                        </span>
                        <span className="text-sm text-gray-500">
                          • {appointment.duration} min
                        </span>
                      </div>

                      {appointment.notes && (
                        <div className="flex items-start space-x-2">
                          <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
                          <span className="text-sm text-gray-600 line-clamp-2">
                            {appointment.notes}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col space-y-2 ml-4">
                    {!isPast && appointment.status === 'scheduled' && (
                      <Button size="sm" variant="outline" className="text-xs">
                        Start
                      </Button>
                    )}
                    {appointment.status === 'in-progress' && (
                      <Button size="sm" variant="default" className="text-xs bg-green-600 hover:bg-green-700">
                        Complete
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModernSectionCard>
  );
};