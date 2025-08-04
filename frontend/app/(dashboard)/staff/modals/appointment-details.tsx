import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Check,
  X,
  Calendar,
  Clock,
  User,
  FileText,
  MapPin,
  Phone,
} from "lucide-react";

export interface AppointmentDetailsModalProps {
  isAppointmentSheetOpen: boolean;
  setIsAppointmentSheetOpen: (open: boolean) => void;
  selectedAppointment: any;
  handleAcceptAppointment: (appointmentId: string) => void;
  openDeclineSheet: (appointmentId: string) => void;
}

const AppointmentDetailsModal = ({
  isAppointmentSheetOpen,
  setIsAppointmentSheetOpen,
  selectedAppointment,
  handleAcceptAppointment,
  openDeclineSheet,
}: AppointmentDetailsModalProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-green-100 text-green-700 border-green-200";
      case "scheduled":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "completed":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "cancelled":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return (
    <Sheet
      open={isAppointmentSheetOpen}
      onOpenChange={setIsAppointmentSheetOpen}
    >
      <SheetContent className="w-full max-w-2xl p-0" side="right">
        <div className="flex flex-col h-full">
          <SheetHeader className="px-6 py-4 border-b bg-gradient-to-r from-purple-50 to-pink-50">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <Calendar className="h-6 w-6 text-purple-600" />
              Appointment Details
            </SheetTitle>
            <SheetDescription className="flex items-center gap-2">
              <User className="h-4 w-4" />
              View and manage appointment information
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 px-6 py-4 custom-scrollbar">
            {selectedAppointment ? (
              <div className="space-y-6">
                {/* Status Badge */}
                <div className="flex justify-center">
                  <Badge
                    className={`px-4 py-2 text-sm font-medium border ${getStatusColor(
                      selectedAppointment.status
                    )}`}
                  >
                    {selectedAppointment.status.charAt(0).toUpperCase() +
                      selectedAppointment.status.slice(1)}
                  </Badge>
                </div>

                {/* Appointment Info */}
                <Card className="bg-blue-50 border-blue-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-blue-600" />
                      Appointment Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <div className="flex items-center gap-3 p-3 bg-white rounded-lg">
                        <Calendar className="h-5 w-5 text-blue-600" />
                        <div>
                          <Label className="text-xs text-gray-600">Date</Label>
                          <p className="font-medium">
                            {new Date(
                              selectedAppointment.appointmentDate
                            ).toLocaleDateString("en-US", {
                              weekday: "long",
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-white rounded-lg">
                        <Clock className="h-5 w-5 text-green-600" />
                        <div>
                          <Label className="text-xs text-gray-600">
                            Time & Duration
                          </Label>
                          <p className="font-medium">
                            {new Date(
                              selectedAppointment.appointmentDate
                            ).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            • {selectedAppointment.duration} minutes
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-white rounded-lg">
                        <MapPin className="h-5 w-5 text-purple-600" />
                        <div>
                          <Label className="text-xs text-gray-600">
                            Appointment Type
                          </Label>
                          <p className="font-medium capitalize">
                            {selectedAppointment.type}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Patient Info */}
                <Card className="bg-green-50 border-green-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <User className="h-4 w-4 text-green-600" />
                      Patient Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center gap-3 p-3 bg-white rounded-lg">
                      <User className="h-5 w-5 text-green-600" />
                      <div>
                        <Label className="text-xs text-gray-600">
                          {selectedAppointment?.firstName
                            ? "Patient Name"
                            : "Patient ID"}
                        </Label>
                        <p className="font-medium">
                          {selectedAppointment.firstName
                            ? `${selectedAppointment?.firstName} ${selectedAppointment?.lastName}`
                            : selectedAppointment.patientId}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Notes */}
                {selectedAppointment.notes && (
                  <Card className="bg-orange-50 border-orange-200">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <FileText className="h-4 w-4 text-orange-600" />
                        Notes
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="p-3 bg-white rounded-lg">
                        <p className="text-sm leading-relaxed">
                          {selectedAppointment.notes}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Action Buttons */}
                {selectedAppointment.status === "scheduled" && (
                  <Card className="bg-gray-50 border-gray-200">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex gap-3">
                        <Button
                          className="flex-1 bg-green-600 hover:bg-green-700"
                          onClick={() => {
                            handleAcceptAppointment(
                              selectedAppointment.appointmentId
                            );
                            setIsAppointmentSheetOpen(false);
                          }}
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Accept Appointment
                        </Button>
                        <Button
                          className="flex-1"
                          variant="destructive"
                          onClick={() => {
                            setIsAppointmentSheetOpen(false);
                            openDeclineSheet(selectedAppointment.appointmentId);
                          }}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Decline
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-4 text-lg font-medium text-gray-900">
                  No appointment selected
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Select an appointment to view its details.
                </p>
              </div>
            )}
          </ScrollArea>

          <div className="px-6 py-4 border-t bg-gray-50">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>Appointment Details</span>
              <span>{new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default AppointmentDetailsModal;
