import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { Plus, Save, Trash2 } from "lucide-react";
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
      <SheetContent side="right" className="w-96 overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {editingAvailabilityId ? "Edit Availability" : "Set Availability"}
          </SheetTitle>
          <SheetDescription>
            Configure availability for{" "}
            {selectedDate && moment(selectedDate).format("MMMM Do, YYYY")}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* Time Slots */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Time Slots</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addTimeSlot}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Slot
              </Button>
            </div>

            {availabilityTimeSlots.map((slot, index) => (
              <div
                key={index}
                className="flex items-center space-x-2 p-3 border rounded-md"
              >
                <Input
                  type="time"
                  value={slot.startTime}
                  onChange={(e) =>
                    updateTimeSlot(index, "startTime", e.target.value)
                  }
                  className="w-24"
                />
                <span className="text-sm text-muted-foreground">to</span>
                <Input
                  type="time"
                  value={slot.endTime}
                  onChange={(e) =>
                    updateTimeSlot(index, "endTime", e.target.value)
                  }
                  className="w-24"
                />
                <Select
                  value={slot.isAvailable.toString()}
                  onValueChange={(value) =>
                    updateTimeSlot(index, "isAvailable", value === "true")
                  }
                >
                  <SelectTrigger className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Available</SelectItem>
                    <SelectItem value="false">Busy</SelectItem>
                  </SelectContent>
                </Select>
                {availabilityTimeSlots.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeTimeSlot(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <textarea
              id="notes"
              value={availabilityNotes}
              onChange={(e) => setAvailabilityNotes(e.target.value)}
              className="w-full min-h-[80px] px-3 py-2 border border-input rounded-md text-sm"
              placeholder="Add any additional notes..."
            />
          </div>

          {/* Actions */}
          <div className="flex justify-between">
            {editingAvailabilityId && (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteAvailability}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </>
                )}
              </Button>
            )}

            <div className="flex space-x-2 ml-auto">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAvailabilitySidebarOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSaveAvailability}
                disabled={isCreating}
              >
                {isCreating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {editingAvailabilityId ? "Update" : "Save"} Availability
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
