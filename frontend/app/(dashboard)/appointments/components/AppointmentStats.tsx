import React from "react";
import moment from "moment";
import { 
  Calendar as CalendarIconLucide,
  Clock,
  Users,
  Activity,
} from "lucide-react";
import { ModernStatsCard } from "@/components/ui/modern/ModernComponents";

interface AppointmentStatsProps {
  appointmentEvents: any[];
  staffMembers: any[];
}

export const AppointmentStats: React.FC<AppointmentStatsProps> = ({
  appointmentEvents,
  staffMembers,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6">
      <ModernStatsCard
        title="Total Appointments"
        value={appointmentEvents.length}
        description="All scheduled appointments"
        icon={CalendarIconLucide}
        variant="primary"
        trend={{
          value:
            appointmentEvents.length > 0
              ? `${Math.round(
                  (appointmentEvents.filter((apt) =>
                    moment(apt.start).isAfter(moment())
                  ).length /
                    appointmentEvents.length) *
                    100
                )}% upcoming`
              : "No data",
          isPositive: true,
        }}
      />
      <ModernStatsCard
        title="Today's Schedule"
        value={
          appointmentEvents.filter((apt) =>
            moment(apt.start).isSame(moment(), "day")
          ).length
        }
        description="Scheduled for today"
        icon={Clock}
        variant="success"
        trend={{
          value: `${
            appointmentEvents.filter(
              (apt) =>
                moment(apt.start).isSame(moment(), "day") &&
                apt.status === "confirmed"
            ).length
          } confirmed`,
          isPositive: true,
        }}
      />
      <ModernStatsCard
        title="Active Staff"
        value={staffMembers.length}
        description="Available for appointments"
        icon={Users}
        variant="info"
      />
      <ModernStatsCard
        title="Completion Rate"
        value={`${
          appointmentEvents.length > 0
            ? Math.round(
                (appointmentEvents.filter((apt) => apt.status === "completed")
                  .length /
                  appointmentEvents.length) *
                  100
              )
            : 0
        }%`}
        description="Successfully completed"
        icon={Activity}
        variant="warning"
        trend={{
          value: `${
            appointmentEvents.filter((apt) => apt.status === "completed")
              .length
          } completed`,
          isPositive: true,
        }}
      />
    </div>
  );
};