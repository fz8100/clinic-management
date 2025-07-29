import { Card, CardContent } from "@/components/ui/card";
import moment from "moment";
import { AppointmentEvent } from "../../types";
import { useState, useEffect } from "react";
import {
  ChatBubbleLeftRightIcon,
  CheckIcon,
  ClockIcon,
  PlayIcon,
  UserIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { useUpdateAppointmentMutation } from "@/store/api/appointmentsApi";
import { useToast } from "@/hooks/useToast";

// Appointment Card Component
interface AppointmentCardProps {
  appointment: AppointmentEvent;
  expanded: boolean;
  refetchAppointments: () => void;
}

function AppointmentCard({
  appointment,
  expanded,
  refetchAppointments,
}: AppointmentCardProps) {
  console.log(appointment);
  const [updateAppointment] = useUpdateAppointmentMutation();
  const { toast } = useToast();
  
  // Local state to track current appointment data
  const [currentAppointment, setCurrentAppointment] = useState(appointment);
  
  // Update local state when appointment prop changes
  useEffect(() => {
    setCurrentAppointment(appointment);
  }, [appointment]);
  const getStatusColor = (status: string) => {
    let calendarEventClass: string =
      "border text-xs rounded-md px-2 py-1 !left-0";
    switch (status) {
      case "scheduled":
        return `${calendarEventClass} bg-yellow-100 border-yellow-300 text-yellow-800`;
      case "confirmed":
        return `${calendarEventClass} bg-cyan-100 border-cyan-300 text-cyan-800"`;
      case "in-progress":
        return `${calendarEventClass} bg-blue-100 border-blue-300 text-blue-800`;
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

  const handleUpdateAppointment = async (
    appointmentId: string,
    status:
      | "scheduled"
      | "confirmed"
      | "in-progress"
      | "completed"
      | "cancelled"
      | "no-show"
  ) => {
    try {
      const result = await updateAppointment({
        appointmentId,
        data: { status },
      }).unwrap();
      
      // Update local state immediately with the new status
      setCurrentAppointment(prev => ({
        ...prev,
        status: status,
        updatedAt: new Date().toISOString()
      }));
      
      toast.success("Appointment updated successfully");
      refetchAppointments();
    } catch (error) {
      toast.error("Failed to update appointment");
    }
  };

  return (
    <Card>
      <CardContent className="p-4 bg-gray-50">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">{currentAppointment.type}</h4>
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                currentAppointment.status
              )}`}
            >
              {currentAppointment.status}
            </span>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-center space-x-2">
              <ClockIcon className="h-4 w-4 text-muted-foreground" />
              <span className="font-bold text-gray-600">
                {moment(currentAppointment.start).format("h:mm A")} -{" "}
                {moment(currentAppointment.end).format("h:mm A")}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <UserIcon className="h-4 w-4 text-muted-foreground" />
              <span className="font-bold text-gray-600">Patient: </span>
              <span className="text-gray-600">
                {currentAppointment.firstName
                  ? `${currentAppointment?.firstName} ${currentAppointment?.lastName}`
                  : currentAppointment.appointmentId}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <ChatBubbleLeftRightIcon className="h-4 w-4 text-muted-foreground" />
              <span className="font-bold text-gray-600">Duration: </span>
              <span className="text-gray-600">
                {currentAppointment.duration} minutes
              </span>
            </div>

            {currentAppointment.notes && (
              <div>
                <span className="font-bold text-gray-600">Notes: </span>
                <span className="text-sm text-gray-600">
                  {currentAppointment.notes}
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center pt-4 gap-3 justify-center">
          {(currentAppointment.status === "scheduled" ||
            currentAppointment.status === "confirmed") && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="bg-white pl-2 pr-3 py-2 text-red-400 border border-red-400"
              onClick={() =>
                handleUpdateAppointment(currentAppointment.appointmentId, "cancelled")
              }
            >
              <XMarkIcon className="h-3 w-3 mr-1" />
              <span className="text-xs">Cancel</span>
            </Button>
          )}
          {currentAppointment.status === "scheduled" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="bg-white pl-2 pr-3 py-2 text-cyan-500 border border-cyan-500"
              onClick={() =>
                handleUpdateAppointment(currentAppointment.appointmentId, "confirmed")
              }
            >
              <XMarkIcon className="h-3 w-3 mr-1" />
              <span className="text-xs">Accept</span>
            </Button>
          )}
          {currentAppointment.status === "confirmed" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="bg-white pl-2 pr-3 py-2 text-blue-500 border border-blue-500"
              onClick={() =>
                handleUpdateAppointment(
                  currentAppointment.appointmentId,
                  "in-progress"
                )
              }
            >
              <PlayIcon className="h-3 w-3 mr-1" />
              <span className="text-xs">Start</span>
            </Button>
          )}

          {currentAppointment.status === "in-progress" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="bg-white pl-2 pr-3 py-2 text-green-500 border border-green-500"
              onClick={() =>
                handleUpdateAppointment(currentAppointment.appointmentId, "completed")
              }
            >
              <CheckIcon className="h-3 w-3 mr-1" />
              <span className="text-xs">Complete</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default AppointmentCard;
