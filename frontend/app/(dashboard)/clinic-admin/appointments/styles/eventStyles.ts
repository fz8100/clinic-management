import { useCallback } from "react";
import { View } from "react-big-calendar";
import { AppointmentEvent, AvailabilityEvent } from "../types";

export const useEventStyleGetter = (currentView: View) => {
  return useCallback(
    (event: AppointmentEvent | AvailabilityEvent) => {
      let styles: any = {
        border: "none",
        borderRadius: currentView === "day" ? "4px" : "4px",
        fontSize: currentView === "day" ? "12px" : "11px",
        padding: currentView === "day" ? "4px 6px" : "2px 4px",
        fontWeight: "400",
        boxShadow: "none",
        transition: "all 0.2s ease-in-out",
        width: "100%",
        margin: "0",
      };

      if ("type" in event && event.type === "availability") {
        const availEvent = event as AvailabilityEvent;
        if (availEvent.isAvailable) {
          // Style availability as background shaded blocks in day view
          if (currentView === "day") {
            styles = {
              backgroundColor: "rgba(34, 197, 94, 0.12)", // Very light green background
              border: "1px solid rgba(34, 197, 94, 0.2)",
              borderRadius: "3px",
              color: "rgba(21, 128, 61, 0.7)",
              fontSize: "10px",
              fontWeight: "400",
              padding: "4px 8px",
              boxShadow: "none",
              cursor: "default", // Not clickable
              zIndex: 1, // Behind appointments
              opacity: 0.9,
              textAlign: "center" as const,
              width: "100%", // Ensure full width
              margin: "0", // No margins for background blocks
              position: "absolute" as const,
              left: "0",
              right: "0",
            };
          } else {
            // Other views keep regular styling
            styles = {
              ...styles,
              backgroundColor: "#dcfce7",
              borderLeft: "4px solid #16a34a",
              color: "#166534",
            };
          }
        } else {
          styles = {
            ...styles,
            backgroundColor: "#fee2e2",
            borderLeft: "4px solid #dc2626",
            color: "#991b1b",
          };
        }
      } else {
        const appointmentEvent = event as AppointmentEvent;
        
        // Handle "show more" events with special styling
        if (appointmentEvent.type === 'show-more') {
          styles = {
            ...styles,
            backgroundColor: "#e0f2fe",
            borderLeft: "4px solid #0284c7",
            color: "#0c4a6e",
            fontWeight: "600",
            cursor: "pointer",
            textAlign: "center" as const,
          };
          return { style: styles };
        }

        // Simplified status-based styling
        const statusColors: Record<string, { bg: string; border: string; color: string }> = {
          scheduled: { bg: "#fef3c7", border: "#f59e0b", color: "#92400e" },
          confirmed: { bg: "#dbeafe", border: "#3b82f6", color: "#1e40af" },
          "in-progress": { bg: "#e9d5ff", border: "#8b5cf6", color: "#6b21a8" },
          completed: { bg: "#dcfce7", border: "#22c55e", color: "#15803d" },
          cancelled: { bg: "#fee2e2", border: "#ef4444", color: "#dc2626" },
          "no-show": { bg: "#f3f4f6", border: "#6b7280", color: "#374151" },
        };
        
        const statusStyle = statusColors[appointmentEvent.status] || statusColors["no-show"];
        
        styles = {
          ...styles,
          backgroundColor: statusStyle.bg,
          borderLeft: currentView === "day" ? `2px solid ${statusStyle.border}` : `3px solid ${statusStyle.border}`,
          color: statusStyle.color,
        };
      }

      return { style: styles };
    },
    [currentView]
  );
};