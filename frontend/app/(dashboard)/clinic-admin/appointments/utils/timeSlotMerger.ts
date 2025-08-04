import { TimeSlot } from "../types";

// Helper function to merge overlapping time slots
export const mergeOverlappingTimeSlots = (
  slots: TimeSlot[]
): TimeSlot[] => {
  if (slots.length <= 1) return slots;

  // Sort slots by start time
  const sortedSlots = [...slots].sort((a, b) => a.start.getTime() - b.start.getTime());
  const merged: TimeSlot[] = [];

  let currentSlot = { ...sortedSlots[0] };

  for (let i = 1; i < sortedSlots.length; i++) {
    const nextSlot = sortedSlots[i];

    // Check if slots overlap or are adjacent (within 1 minute)
    if (nextSlot.start.getTime() <= currentSlot.end.getTime() + 60000) {
      // Merge slots - extend the end time if necessary
      currentSlot.end = new Date(Math.max(currentSlot.end.getTime(), nextSlot.end.getTime()));
    } else {
      // No overlap, add current slot to merged array and start new slot
      merged.push(currentSlot);
      currentSlot = { ...nextSlot };
    }
  }

  // Add the last slot
  merged.push(currentSlot);

  return merged;
};