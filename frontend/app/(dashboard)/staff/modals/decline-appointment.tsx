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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/useToast";
import { useState } from "react";

export interface DeclineAppointmentModalProps {
  isDeclineSheetOpen: boolean;
  setIsDeclineSheetOpen: (open: boolean) => void;
  updateAppointment: any;
  selectedAppointmentId: string;
  setSelectedAppointmentId: (id: string) => void;
}

const DeclineAppointmentModal = ({
  isDeclineSheetOpen,
  setIsDeclineSheetOpen,
  updateAppointment,
  selectedAppointmentId,
  setSelectedAppointmentId,
}: DeclineAppointmentModalProps) => {
  const [declineReason, setDeclineReason] = useState("");
  const { toast } = useToast();

  const handleDeclineAppointment = async () => {
    try {
      await updateAppointment({
        appointmentId: selectedAppointmentId,
        data: {
          status: "cancelled",
          notes: `Cancelled by staff: ${declineReason}`,
        },
      }).unwrap();
      toast.success("Appointment declined successfully");
      setIsDeclineSheetOpen(false);
      setDeclineReason("");
      setSelectedAppointmentId("");
    } catch (error) {
      toast.error("Failed to decline appointment");
    }
  };

  return (
    <Sheet open={isDeclineSheetOpen} onOpenChange={setIsDeclineSheetOpen}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Decline Appointment</SheetTitle>
          <SheetDescription>
            Please provide a reason for declining this appointment.
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="reason">Reason for declining</Label>
            <Textarea
              id="reason"
              placeholder="Please explain why you need to decline this appointment..."
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              className="mt-2"
            />
          </div>
        </div>
        <SheetFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setIsDeclineSheetOpen(false);
              setDeclineReason("");
              setSelectedAppointmentId("");
            }}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDeclineAppointment}
            disabled={!declineReason.trim()}
          >
            Decline Appointment
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default DeclineAppointmentModal;
