import { Card, CardContent } from "@/components/ui/card";
import { Clock, Users } from "lucide-react";
import moment from "moment";
import { AppointmentEvent } from "../../types";

// Appointment Card Component
interface AppointmentCardProps {
  appointment: AppointmentEvent;
  expanded: boolean;
}

function AppointmentCard({ appointment, expanded }: AppointmentCardProps) {
  const getStatusColor = (status: string) => {
    let calendarEventClass: string =
      "border text-xs rounded-md px-2 py-1 !left-0";
    switch (status) {
      case "scheduled":
        return `${calendarEventClass} bg-yellow-100 border-yellow-300 text-yellow-800`;
      case "confirmed":
        return `${calendarEventClass} bg-cyan-100 border-cyan-300 text-cyan-800"`;
      case "in-progress":
        return `${calendarEventClass} bg-purple-100 border-purple-300 text-purple-800`;
      case "completed":
        return `${calendarEventClass} border-green-300 bg-green-100 text-green-800`;
      case "cancelled":
        return `${calendarEventClass} bg-red-100 text-red-800 border-red-300`;
      case "no-show":
        return `${calendarEventClass} bg-gray-100 text-gray-800 border-gray-300`;
      default:
        return `${calendarEventClass}bg-gray-100 text-gray-800`;
    }
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">{appointment.type}</h4>
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                appointment.status
              )}`}
            >
              {appointment.status}
            </span>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>
                {moment(appointment.start).format("h:mm A")} -{" "}
                {moment(appointment.end).format("h:mm A")}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span>Patient: {appointment.patientName}</span>
            </div>

            <div>
              <span className="text-muted-foreground">Duration: </span>
              <span>{appointment.duration} minutes</span>
            </div>

            {appointment.notes && (
              <div>
                <span className="text-muted-foreground">Notes: </span>
                <span className="text-sm">{appointment.notes}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default AppointmentCard;
