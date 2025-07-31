import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { X, AlertCircle, FileText, MessageSquare } from "lucide-react";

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
      <SheetContent className="w-full max-w-2xl p-0" side="right">
        <div className="flex flex-col h-full">
          <SheetHeader className="px-6 py-4 border-b bg-gradient-to-r from-red-50 to-pink-50">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <X className="h-6 w-6 text-red-600" />
              Decline Appointment
            </SheetTitle>
            <SheetDescription className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Please provide a reason for declining this appointment
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-6">
              {/* Warning Alert */}
              <Alert className="border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">
                  <strong>Important:</strong> Declining this appointment will cancel it and notify the patient. 
                  This action cannot be undone.
                </AlertDescription>
              </Alert>

              {/* Reason Input */}
              <Card className="bg-orange-50 border-orange-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-orange-600" />
                    Reason for Declining *
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <Textarea
                    id="reason"
                    placeholder="Please provide a clear explanation for why you need to decline this appointment. This will help the patient understand and reschedule appropriately..."
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    rows={4}
                    className="bg-white resize-none"
                  />
                  <div className="mt-2 text-xs text-gray-600">
                    {declineReason.length}/500 characters
                  </div>
                </CardContent>
              </Card>

              {/* Examples */}
              <Card className="bg-blue-50 border-blue-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-600" />
                    Example Reasons
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 text-sm">
                    <div className="p-2 bg-white rounded border-l-2 border-blue-300">
                      "I have a medical emergency and need to attend to another patient."
                    </div>
                    <div className="p-2 bg-white rounded border-l-2 border-blue-300">
                      "I'm not available at this time due to a scheduling conflict."
                    </div>
                    <div className="p-2 bg-white rounded border-l-2 border-blue-300">
                      "This appointment requires specialized equipment that's currently unavailable."
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Validation */}
              {declineReason.trim() && declineReason.length < 10 && (
                <Alert className="border-yellow-200 bg-yellow-50">
                  <AlertCircle className="h-4 w-4 text-yellow-600" />
                  <AlertDescription className="text-yellow-700">
                    Please provide a more detailed reason (at least 10 characters).
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </ScrollArea>

          {/* Actions */}
          <div className="px-6 py-4 border-t bg-gray-50">
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeclineSheetOpen(false);
                  setDeclineReason("");
                  setSelectedAppointmentId("");
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeclineAppointment}
                disabled={!declineReason.trim() || declineReason.length < 10}
                className="flex-1"
              >
                <X className="h-4 w-4 mr-2" />
                Decline Appointment
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default DeclineAppointmentModal;
