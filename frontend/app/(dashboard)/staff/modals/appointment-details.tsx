import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Check, X } from "lucide-react";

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
  return (
    <Sheet
      open={isAppointmentSheetOpen}
      onOpenChange={setIsAppointmentSheetOpen}
    >
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Appointment Details</SheetTitle>
          <SheetDescription>
            View and manage appointment information
          </SheetDescription>
        </SheetHeader>
        {selectedAppointment && (
          <div className="space-y-4 py-4">
            <div className="grid gap-4">
              <div>
                <Label className="text-sm font-medium">Date & Time</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {new Date(
                    selectedAppointment.appointmentDate
                  ).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}{" "}
                  at{" "}
                  {new Date(
                    selectedAppointment.appointmentDate
                  ).toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium">Type</Label>
                <p className="text-sm text-muted-foreground mt-1 capitalize">
                  {selectedAppointment.type}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium">Duration</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedAppointment.duration} minutes
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium">
                  {selectedAppointment?.firstName
                    ? "Patient Name"
                    : "Patient ID"}
                </Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedAppointment.firstName
                    ? `${selectedAppointment?.firstName} ${selectedAppointment?.lastName}`
                    : selectedAppointment.patientId}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium">Status</Label>
                <span
                  className={`inline-block px-2 py-1 rounded-full text-xs mt-1 ${
                    selectedAppointment.status === "confirmed"
                      ? "bg-success-100 text-success-700"
                      : selectedAppointment.status === "scheduled"
                      ? "bg-warning-100 text-warning-700"
                      : "bg-muted-100 text-muted-700"
                  }`}
                >
                  {selectedAppointment.status}
                </span>
              </div>
              {selectedAppointment.notes && (
                <div>
                  <Label className="text-sm font-medium">Notes</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {selectedAppointment.notes}
                  </p>
                </div>
              )}
            </div>

            {selectedAppointment.status === "scheduled" && (
              <div className="flex gap-2 pt-4">
                <Button
                  className="flex-1"
                  onClick={() => {
                    handleAcceptAppointment(selectedAppointment.appointmentId);
                    setIsAppointmentSheetOpen(false);
                  }}
                >
                  <Check className="h-4 w-4 mr-2" />
                  Accept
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
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default AppointmentDetailsModal;
