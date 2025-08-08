"use client";

import React from "react";
import { 
  Bell,
  AlertTriangle,
  Info,
  AlertCircle,
  X,
  ExternalLink,
  CheckCircle
} from "lucide-react";
import { ModernSectionCard } from "@/components/ui/modern/ModernComponents";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";

interface AlertsSectionProps {
  alerts: any[];
  isLoading: boolean;
}

const getSeverityIcon = (severity: string) => {
  switch (severity) {
    case 'critical':
      return <AlertTriangle className="h-4 w-4 text-red-500" />;
    case 'warning':
      return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    case 'info':
      return <Info className="h-4 w-4 text-blue-500" />;
    default:
      return <Bell className="h-4 w-4 text-gray-500" />;
  }
};

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'critical':
      return 'bg-red-50 border-red-200 text-red-800';
    case 'warning':
      return 'bg-yellow-50 border-yellow-200 text-yellow-800';
    case 'info':
      return 'bg-blue-50 border-blue-200 text-blue-800';
    default:
      return 'bg-gray-50 border-gray-200 text-gray-800';
  }
};

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'inventory':
      return '📦';
    case 'appointments':
      return '📅';
    case 'financial':
      return '💰';
    case 'system':
      return '⚙️';
    default:
      return '🔔';
  }
};

export const AlertsSection: React.FC<AlertsSectionProps> = ({
  alerts,
  isLoading
}) => {
  const { t } = useTranslation();

  const criticalAlerts = alerts.filter(alert => alert.severity === 'critical');
  const otherAlerts = alerts.filter(alert => alert.severity !== 'critical');

  return (
    <ModernSectionCard
      title={t('DASHBOARD.ALERTS_NOTIFICATIONS')}
      description={`${alerts.length} ${t('DASHBOARD.ACTIVE_ALERTS')}`}
      icon={Bell}
      variant="warning"
      loading={isLoading}
      headerActions={
        alerts.length > 0 && (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
            {criticalAlerts.length} Critical
          </Badge>
        )
      }
    >
      {alerts.length === 0 ? (
        <div className="text-center py-8">
          <CheckCircle className="mx-auto h-12 w-12 text-green-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t('DASHBOARD.NO_ALERTS')}
          </h3>
          <p className="text-gray-500">
            {t('DASHBOARD.ALL_SYSTEMS_NORMAL')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Critical Alerts First */}
          {criticalAlerts.map((alert) => (
            <div
              key={alert.alertId}
              className={`p-3 rounded-lg border-2 ${getSeverityColor(alert.severity)}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  <div className="flex-shrink-0 pt-0.5">
                    {getSeverityIcon(alert.severity)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-lg">{getTypeIcon(alert.type)}</span>
                      <p className="text-sm font-medium text-gray-900">
                        {alert.title}
                      </p>
                      <Badge variant="outline" className="text-xs">
                        {alert.severity.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      {alert.description}
                    </p>
                    {alert.actionText && alert.actionUrl && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="text-xs"
                        onClick={() => window.open(alert.actionUrl, '_blank')}
                      >
                        {alert.actionText}
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </Button>
                    )}
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="p-1">
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}

          {/* Other Alerts */}
          {otherAlerts.slice(0, 3).map((alert) => (
            <div
              key={alert.alertId}
              className="p-3 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  <div className="flex-shrink-0 pt-0.5">
                    {getSeverityIcon(alert.severity)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span>{getTypeIcon(alert.type)}</span>
                      <p className="text-sm font-medium text-gray-900">
                        {alert.title}
                      </p>
                    </div>
                    <p className="text-xs text-gray-600">
                      {alert.description}
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="p-1">
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}

          {alerts.length > 4 && (
            <div className="pt-3 border-t border-gray-200">
              <Button variant="ghost" size="sm" className="w-full text-sm text-gray-600">
                View all {alerts.length} alerts
              </Button>
            </div>
          )}
        </div>
      )}
    </ModernSectionCard>
  );
};