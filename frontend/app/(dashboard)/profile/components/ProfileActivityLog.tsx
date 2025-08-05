"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { ModernEmptyState, ModernLoadingState } from "@/components/ui/modern/ModernComponents";
import { useGetUserActivityQuery } from "@/store/api/userActivityApi";
import {
  User,
  Shield,
  Edit3,
  LogIn,
  Settings,
  Calendar,
  Clock,
  FileText,
  Users,
} from "lucide-react";

interface ProfileActivityLogProps {
  userId: string;
}

const ProfileActivityLog: React.FC<ProfileActivityLogProps> = ({ userId }) => {
  // Fetch real activity data from API
  const { 
    data: activityData, 
    isLoading, 
    error 
  } = useGetUserActivityQuery(
    { userId, limit: 10 },
    { skip: !userId }
  );

  const activities = activityData?.activities || [];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'login':
        return <LogIn className="h-4 w-4" />;
      case 'profile_update':
        return <Edit3 className="h-4 w-4" />;
      case 'appointment':
        return <Calendar className="h-4 w-4" />;
      case 'patient_interaction':
        return <Users className="h-4 w-4" />;
      case 'system':
        return <Settings className="h-4 w-4" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'login':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'profile_update':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'appointment':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'patient_interaction':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'system':
        return 'bg-indigo-100 text-indigo-700 border-indigo-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const formatRelativeTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return 'Just now';
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 604800) {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days} day${days > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <ModernLoadingState title="Loading recent activity..." />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <ModernEmptyState
        title="Unable to Load Activity"
        description="There was an issue loading your recent activity. Please try again later."
        icon={Calendar}
      />
    );
  }

  if (activities.length === 0) {
    return (
      <ModernEmptyState
        title="No Activity Yet"
        description="Your account activity will appear here as you use the system"
        icon={Calendar}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Activity Timeline */}
      <div className="relative space-y-4">
        {activities.map((activity, index) => (
          <div key={activity.id} className="relative flex items-start space-x-3">
            {/* Timeline Line */}
            {index < activities.length - 1 && (
              <div className="absolute left-4 top-8 w-0.5 h-16 bg-gray-200" />
            )}
            
            {/* Activity Icon */}
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${getActivityColor(activity.type)} border`}>
              {getActivityIcon(activity.type)}
            </div>
            
            {/* Activity Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium text-gray-900">
                  {activity.action}
                </p>
                <div className="flex items-center text-xs text-gray-500">
                  <Clock className="h-3 w-3 mr-1" />
                  {formatRelativeTime(activity.timestamp)}
                </div>
              </div>
              
              <p className="text-sm text-gray-600">
                {activity.description}
              </p>
              
              {/* Activity Type Badge */}
              <div className="mt-2">
                <Badge variant="outline" className="text-xs">
                  {activity.type.replace('_', ' ').charAt(0).toUpperCase() + activity.type.replace('_', ' ').slice(1)}
                </Badge>
              </div>

              {/* Additional metadata if available */}
              {activity.metadata && (
                <div className="mt-2 text-xs text-gray-400">
                  {activity.ipAddress && (
                    <span>IP: {activity.ipAddress}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Load More (Future Enhancement) */}
      <div className="text-center pt-4 border-t">
        <p className="text-sm text-gray-500">
          Showing recent activity. Full activity logs are retained for security purposes.
        </p>
      </div>
    </div>
  );
};

export default ProfileActivityLog;