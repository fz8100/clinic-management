import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import moment from "moment";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Save, Trash2, Clock, Calendar, FileText, UserCheck } from "lucide-react";
import {
  StaffAvailability,
  useCreateStaffAvailabilityMutation,
  useDeleteStaffAvailabilityMutation,
  type TimeSlot,
} from "@/store/api/staffAvailabilityApi";
import { useAppSelector } from "@/hooks/redux";
import {
  selectCurrentUser,
  selectUserClinic,
  selectUserRole,
} from "@/store/slices/authSlice";
import { XMarkIcon } from "@heroicons/react/24/outline";

export interface AvailabilityManagementProps {
  availabilitySidebarOpen: boolean;
  setAvailabilitySidebarOpen: (open: boolean) => void;
  selectedDate: Date | null;
  setSelectedDate: (date: Date | null) => void;
  availabilityTimeSlots: Array<{
    startTime: string;
    endTime: string;
    isAvailable: boolean;
  }>;
  refetchAvailability: () => void;
  selectedStaff: string | null;
  setAvailabilityTimeSlots: (
    slots: Array<{ startTime: string; endTime: string; isAvailable: boolean }>
  ) => void;
  availabilityNotes: string;
  editingAvailabilityId: string | null;
  setAvailabilityNotes: (notes: string) => void;
  setEditingAvailabilityId: (id: string | null) => void;
  availabilityData:
    | {
        availability: StaffAvailability[];
        count: number;
      }
    | undefined;
}

const AvailabilityManagement = ({
  availabilitySidebarOpen,
  setAvailabilitySidebarOpen,
  selectedDate,
  availabilityTimeSlots,
  editingAvailabilityId,
  availabilityData,
  setSelectedDate,
  setEditingAvailabilityId,
  setAvailabilityTimeSlots,
  refetchAvailability,
  availabilityNotes,
  setAvailabilityNotes,
  selectedStaff,
}: AvailabilityManagementProps) => {
  const [deleteStaffAvailability, { isLoading: isDeleting }] =
    useDeleteStaffAvailabilityMutation();

  // Mutations and data fetching - moved before conditional return
  const [createStaffAvailability, { isLoading: isCreating }] =
    useCreateStaffAvailabilityMutation();

  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);

  const handleDeleteAvailability = async () => {
    if (!editingAvailabilityId) return;

    try {
      // Find the availability object to get staffId and date
      const availabilityToDelete = availabilityData?.availability?.find(
        (avail) => avail.availabilityId === editingAvailabilityId
      );
      if (!availabilityToDelete) throw new Error("Availability not found");

      await deleteStaffAvailability({
        availabilityId: editingAvailabilityId,
        staffId: availabilityToDelete.staffId,
        date: availabilityToDelete.date,
        clinicId: clinicId,
      }).unwrap();
      setAvailabilitySidebarOpen(false);
      setSelectedDate(null);
      setEditingAvailabilityId(null);
      refetchAvailability();
    } catch (error) {
      console.error("Failed to delete availability:", error);
    }
  };

  const addTimeSlot = () => {
    setAvailabilityTimeSlots([
      ...availabilityTimeSlots,
      {
        startTime: "09:00",
        endTime: "10:00",
        isAvailable: true,
      },
    ]);
  };

  const updateTimeSlot = (
    index: number,
    field: keyof TimeSlot,
    value: string | boolean
  ) => {
    const newSlots = [...availabilityTimeSlots];
    newSlots[index] = { ...newSlots[index], [field]: value };
    setAvailabilityTimeSlots(newSlots);
  };

  const removeTimeSlot = (index: number) => {
    setAvailabilityTimeSlots(
      availabilityTimeSlots.filter((_, i) => i !== index)
    );
  };

  const handleSaveAvailability = async () => {
    if (!selectedDate || !clinicId) return;

    const targetStaffId = userRole === "staff" ? user?.userId : selectedStaff;
    if (!targetStaffId) return;

    try {
      await createStaffAvailability({
        staffId: targetStaffId,
        clinicId,
        date: moment(selectedDate).format("YYYY-MM-DD"),
        timeSlots: availabilityTimeSlots,
        notes: availabilityNotes,
      }).unwrap();

      // Close sidebar and refresh data
      setAvailabilitySidebarOpen(false);
      setSelectedDate(null);
      setEditingAvailabilityId(null);
      refetchAvailability();
    } catch (error) {
      console.error("Failed to save availability:", error);
    }
  };
  return (
    <Sheet
      open={availabilitySidebarOpen}
      onOpenChange={setAvailabilitySidebarOpen}
    >
      <SheetContent className="w-full max-w-2xl p-0" side="right">
        <div className="flex flex-col h-full">
          <SheetHeader className="px-6 py-4 border-b bg-gradient-to-r from-green-50 to-emerald-50">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <UserCheck className="h-6 w-6 text-green-600" />
              {editingAvailabilityId ? "Edit Availability" : "Set Availability"}
            </SheetTitle>
            <SheetDescription className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Configure your working hours for{" "}
              {selectedDate && moment(selectedDate).format("MMMM Do, YYYY")}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-6">
              {/* Time Slots Section */}
              <Card className="bg-blue-50 border-blue-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-blue-600" />
                      Time Slots
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addTimeSlot}
                      className="bg-blue-600 text-white hover:bg-blue-700 border-blue-600"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Slot
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0 space-y-3">
                  {availabilityTimeSlots.length === 0 ? (
                    <div className="text-center py-8">
                      <Clock className="mx-auto h-8 w-8 text-gray-400" />
                      <p className="text-sm text-gray-500 mt-2">
                        No time slots configured. Add your first time slot to get started.
                      </p>
                    </div>
                  ) : (
                    availabilityTimeSlots.map((slot, index) => (
                      <div
                        key={index}
                        className="flex items-center space-x-3 p-4 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center space-x-2 flex-1">
                          <Input
                            type="time"
                            value={slot.startTime}
                            onChange={(e) =>
                              updateTimeSlot(index, "startTime", e.target.value)
                            }
                            className="flex-1 text-center font-medium"
                          />
                          <span className="text-sm text-gray-500 font-medium">to</span>
                          <Input
                            type="time"
                            value={slot.endTime}
                            onChange={(e) =>
                              updateTimeSlot(index, "endTime", e.target.value)
                            }
                            className="flex-1 text-center font-medium"
                          />
                        </div>
                        <Select
                          value={slot.isAvailable.toString()}
                          onValueChange={(value) =>
                            updateTimeSlot(index, "isAvailable", value === "true")
                          }
                        >
                          <SelectTrigger className={`w-24 ${
                            slot.isAvailable 
                              ? 'bg-green-50 text-green-700 border-green-200' 
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="true">
                              <span className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full" />
                                Available
                              </span>
                            </SelectItem>
                            <SelectItem value="false">
                              <span className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-red-500 rounded-full" />
                                Busy
                              </span>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        {availabilityTimeSlots.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeTimeSlot(index)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Notes Section */}
              <Card className="bg-orange-50 border-orange-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="h-4 w-4 text-orange-600" />
                    Additional Notes
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <Textarea
                    id="notes"
                    value={availabilityNotes}
                    onChange={(e) => setAvailabilityNotes(e.target.value)}
                    placeholder="Add any additional notes about your availability..."
                    rows={3}
                    className="bg-white resize-none"
                  />
                </CardContent>
              </Card>

              {/* Summary */}
              {availabilityTimeSlots.length > 0 && (
                <Card className="bg-gray-50 border-gray-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Total Slots:</span>
                        <div className="font-medium">{availabilityTimeSlots.length}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Available Slots:</span>
                        <div className="font-medium text-green-600">
                          {availabilityTimeSlots.filter(slot => slot.isAvailable).length}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-600">Busy Slots:</span>
                        <div className="font-medium text-red-600">
                          {availabilityTimeSlots.filter(slot => !slot.isAvailable).length}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-600">Date:</span>
                        <div className="font-medium">
                          {selectedDate && moment(selectedDate).format("MMM DD")}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </ScrollArea>

          {/* Actions */}
          <div className="px-6 py-4 border-t bg-gray-50">
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAvailabilitySidebarOpen(false)}
                className="flex-1"
                disabled={isCreating}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSaveAvailability}
                disabled={isCreating || availabilityTimeSlots.length === 0}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                {isCreating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {editingAvailabilityId ? "Update Availability" : "Save Availability"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default AvailabilityManagement;
