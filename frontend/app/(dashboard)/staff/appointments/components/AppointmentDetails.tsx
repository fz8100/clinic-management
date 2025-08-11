"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Calendar,
  Clock,
  User,
  FileText,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import type { AppointmentWithPatient } from "../../types";
import { AppointmentSOAPNotes } from "@/components/appointments/AppointmentSOAPNotes";

interface AppointmentDetailsProps {
  appointment: AppointmentWithPatient | null;
  isOpen: boolean;
  onClose: () => void;
  onAction?: (action: string, appointmentId: string) => void;
}

const AppointmentDetails: React.FC<AppointmentDetailsProps> = ({
  appointment,
  isOpen,
  onClose,
  onAction,
}) => {
  if (!appointment) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'confirmed':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'scheduled':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'cancelled':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    };
  };

  const { date, time } = formatDateTime(appointment.appointmentDate);

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-96 overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Appointment Details
          </SheetTitle>
          <SheetDescription>
            View and manage appointment information
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 py-6">
          {/* Status Badge */}
          <div className="flex justify-center">
            <Badge className={`${getStatusColor(appointment.status)} px-3 py-1`}>
              {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1).replace('-', ' ')}
            </Badge>
          </div>

          {/* Date and Time */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
            <div className="flex items-center gap-3 mb-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-blue-900">Schedule</h3>
            </div>
            <div className="space-y-1">
              <p className="text-blue-800 font-medium">{date}</p>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600" />
                <span className="text-blue-700">{time}</span>
                <span className="text-blue-600 text-sm">({appointment.duration} minutes)</span>
              </div>
            </div>
          </div>

          {/* Patient Information */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
            <div className="flex items-center gap-3 mb-3">
              <User className="h-5 w-5 text-purple-600" />
              <h3 className="font-semibold text-purple-900">Patient Information</h3>
            </div>
            <div className="space-y-2">
              <p className="font-medium text-purple-800">
                {appointment.patientName || `Patient ${appointment.patientId.slice(-8)}`}
              </p>
              {appointment.patientEmail && (
                <div className="flex items-center gap-2 text-purple-700">
                  <Mail className="h-4 w-4" />
                  <span className="text-sm">{appointment.patientEmail}</span>
                </div>
              )}
              {appointment.patientPhone && (
                <div className="flex items-center gap-2 text-purple-700">
                  <Phone className="h-4 w-4" />
                  <span className="text-sm">{appointment.patientPhone}</span>
                </div>
              )}
              <div className="text-xs text-purple-600 mt-2">
                Patient ID: {appointment.patientId.slice(-8)}
              </div>
            </div>
          </div>

          {/* Appointment Details */}
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200">
            <div className="flex items-center gap-3 mb-3">
              <FileText className="h-5 w-5 text-gray-600" />
              <h3 className="font-semibold text-gray-900">Appointment Details</h3>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Type:</span>
                <span className="font-medium text-gray-900 capitalize">{appointment.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Duration:</span>
                <span className="font-medium text-gray-900">{appointment.duration} minutes</span>
              </div>
              {appointment.notes && (
                <div>
                  <span className="text-gray-600 block mb-1">Notes:</span>
                  <p className="text-sm text-gray-800 bg-white p-2 rounded border">
                    {appointment.notes}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Medical Information (if completed) */}
          {appointment.status === 'completed' && (appointment.diagnosis || appointment.medications) && (
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
              <div className="flex items-center gap-3 mb-3">
                <FileText className="h-5 w-5 text-green-600" />
                <h3 className="font-semibold text-green-900">Medical Summary</h3>
              </div>
              <div className="space-y-2">
                {appointment.diagnosis && (
                  <div>
                    <span className="text-green-700 font-medium block mb-1">Diagnosis:</span>
                    <p className="text-sm text-green-800 bg-white p-2 rounded border">
                      {appointment.diagnosis}
                    </p>
                  </div>
                )}
                {appointment.medications && (
                  <div>
                    <span className="text-green-700 font-medium block mb-1">Medications:</span>
                    <p className="text-sm text-green-800 bg-white p-2 rounded border">
                      {appointment.medications}
                    </p>
                  </div>
                )}
                {appointment.followUpRequired && (
                  <div className="flex items-center gap-2 text-green-700">
                    <Badge variant="outline" className="bg-green-100 text-green-700">
                      Follow-up Required
                    </Badge>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SOAP Notes Section */}
          <div className="space-y-4">
            <AppointmentSOAPNotes
              appointmentId={appointment.appointmentId}
              patientId={appointment.patientId}
              isCompleted={appointment.status === 'completed'}
              canEdit={appointment.status !== 'cancelled'}
            />
          </div>

          {/* Action Buttons */}
          {onAction && appointment.status !== 'completed' && appointment.status !== 'cancelled' && (
            <div className="flex gap-2 pt-4 border-t">
              {appointment.status === 'scheduled' && (
                <>
                  <Button
                    onClick={() => onAction('accept', appointment.appointmentId)}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    size="sm"
                  >
                    Accept
                  </Button>
                  <Button
                    onClick={() => onAction('decline', appointment.appointmentId)}
                    variant="outline"
                    className="flex-1 border-red-300 text-red-700 hover:bg-red-50"
                    size="sm"
                  >
                    Decline
                  </Button>
                </>
              )}
              {appointment.status === 'confirmed' && (
                <Button
                  onClick={() => onAction('complete', appointment.appointmentId)}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  size="sm"
                >
                  Mark as Complete
                </Button>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default AppointmentDetails;