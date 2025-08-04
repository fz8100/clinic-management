import { useCallback } from "react";
import { View } from "react-big-calendar";
import { AppointmentEvent } from "../hooks/useAppointmentEvents";
import { AvailabilityEvent } from "../hooks/useAvailabilityEvents";

export const useEventStyleGetter = (currentView: View) => {
  return useCallback(
    (event: AppointmentEvent | AvailabilityEvent) => {
      let styles: any = {
        border: "none",
        borderRadius: currentView === "day" ? "8px" : "6px",
        fontSize: currentView === "day" ? "13px" : "11px",
        padding: currentView === "day" ? "8px" : "4px",
        fontWeight: "500",
        boxShadow:
          currentView === "day"
            ? "0 2px 4px rgba(0,0,0,0.1)"
            : "0 1px 2px rgba(0,0,0,0.1)",
        transition: "all 0.2s ease-in-out",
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

        switch (appointmentEvent.status) {
          case "scheduled":
            styles = {
              ...styles,
              backgroundColor: "#fef3c7",
              borderLeft: "4px solid #f59e0b",
              color: "#92400e",
            };
            break;
          case "confirmed":
            styles = {
              ...styles,
              backgroundColor: "#dbeafe",
              borderLeft: "4px solid #3b82f6",
              color: "#1e40af",
            };
            break;
          case "in-progress":
            styles = {
              ...styles,
              backgroundColor: "#e9d5ff",
              borderLeft: "4px solid #8b5cf6",
              color: "#6b21a8",
            };
            break;
          case "completed":
            styles = {
              ...styles,
              backgroundColor: "#dcfce7",
              borderLeft: "4px solid #22c55e",
              color: "#15803d",
            };
            break;
          case "cancelled":
            styles = {
              ...styles,
              backgroundColor: "#fee2e2",
              borderLeft: "4px solid #ef4444",
              color: "#dc2626",
            };
            break;
          case "no-show":
            styles = {
              ...styles,
              backgroundColor: "#f3f4f6",
              borderLeft: "4px solid #6b7280",
              color: "#374151",
            };
            break;
          default:
            styles = {
              ...styles,
              backgroundColor: "#f3f4f6",
              borderLeft: "4px solid #6b7280",
              color: "#374151",
            };
        }
      }

      return { style: styles };
    },
    [currentView]
  );
};