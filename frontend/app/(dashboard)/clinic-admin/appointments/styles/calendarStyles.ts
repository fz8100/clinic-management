// Enhanced calendar CSS styles
export const getCalendarStyles = () => `
  /* Enhanced calendar styling */
  .rbc-calendar {
    background: transparent;
  }
  
  /* Week view enhancements */
  .rbc-time-view .rbc-time-gutter-col {
    background: linear-gradient(to bottom, #f8fafc, #f1f5f9);
    border-right: 2px solid #e2e8f0;
  }
  
  .rbc-time-view .rbc-time-content {
    background: white;
  }
  
  .rbc-time-view .rbc-day-slot .rbc-time-slot {
    border-bottom: 1px solid #f1f5f9;
    transition: background-color 0.2s ease;
  }
  
  .rbc-time-view .rbc-day-slot .rbc-time-slot:hover {
    background-color: #f8fafc;
  }
  
  /* Full-width appointments in weekly view */
  .rbc-time-view .rbc-event {
    border-radius: 6px;
  }
  
  /* Weekly view specific - full width appointments */
  .rbc-time-view.rbc-week-view .rbc-event {
    margin: 1px 0 !important;
    width: calc(100% - 2px) !important;
    left: 1px !important;
    right: 1px !important;
  }
  
  /* Weekly appointment styling */
  .weekly-appointment-block {
    width: 100% !important;
    margin: 0 !important;
    padding: 4px 6px !important;
    border-radius: 4px !important;
    font-size: 11px !important;
    line-height: 1.2 !important;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    box-sizing: border-box;
  }
  
  .weekly-appointment-block:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    z-index: 10;
  }
  
  /* Day view - full width appointments */
  .rbc-time-view.rbc-day-view .rbc-event {
    margin: 1px 0 !important;
    width: calc(100% - 2px) !important;
    left: 1px !important;
    right: 1px !important;
  }
  
  /* Month view normal margins */
  .rbc-month-view .rbc-event {
    margin: 1px 2px;
  }
  
  /* Day view enhancements */
  .rbc-day-view .rbc-time-gutter-col {
    background: linear-gradient(to bottom, #f0fdfa, #ecfdf5);
    border-right: 2px solid #d1fae5;
  }
  
  /* Time slots hover effects */
  .rbc-day-slot .rbc-time-slot {
    transition: all 0.2s ease;
    cursor: pointer;
  }
  
  .rbc-day-slot .rbc-time-slot:hover {
    background-color: rgba(16, 185, 129, 0.05);
    transform: scale(1.01);
  }
  
  /* Event hover effects */
  .rbc-event {
    cursor: pointer;
    transition: all 0.2s ease-in-out !important;
  }
  
  .rbc-event:hover {
    transform: translateY(-1px) !important;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
    z-index: 10 !important;
  }
  
  /* Header styling */
  .rbc-header {
    padding: 8px;
    font-weight: 600;
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    border-bottom: 2px solid #e2e8f0;
  }
  
  /* Today highlight */
  .rbc-today {
    background-color: rgba(59, 130, 246, 0.05) !important;
  }
  
  /* Month view improvements */
  .rbc-month-view .rbc-day-bg.rbc-off-range-bg {
    background-color: #f9fafb;
  }
  
  .rbc-month-view .rbc-day-bg:hover {
    background-color: #f3f4f6;
    transition: background-color 0.2s ease;
  }

  /* Current time indicator for day/week views */
  .rbc-current-time-indicator {
    background-color: #ef4444;
    height: 2px;
    box-shadow: 0 1px 3px rgba(239, 68, 68, 0.3);
  }
  
  /* Selection highlighting */
  .rbc-selected {
    background-color: rgba(59, 130, 246, 0.1) !important;
    border: 2px solid #3b82f6 !important;
  }
  
  /* Time gutter styling for 12-hour format */
  .rbc-time-gutter .rbc-timeslot-group {
    border-bottom: 1px solid #e5e7eb;
  }
  
  .rbc-time-view .rbc-time-gutter .rbc-time-slot {
    color: #6b7280;
    font-size: 11px;
    font-weight: 600;
    text-align: right;
    padding-right: 8px;
  }
  
  /* Enhance AM/PM visibility */
  .rbc-time-view .rbc-time-gutter .rbc-time-slot:nth-child(odd) {
    color: #374151;
    font-weight: 700;
  }
  
  /* Improve full 24-hour view readability */
  .rbc-time-view .rbc-time-content {
    border-left: 2px solid #e5e7eb;
  }
  
  /* Better hour indicators for full 24-hour view */
  .rbc-time-view .rbc-time-gutter {
    background: linear-gradient(to bottom, #fafafa, #f3f4f6);
    width: 80px;
    min-width: 80px;
  }
  
  /* Special styling for late night/early morning hours */
  .rbc-time-view .rbc-time-gutter .rbc-time-slot:first-child,
  .rbc-time-view .rbc-time-gutter .rbc-time-slot:last-child {
    background-color: #f8fafc;
    font-weight: 700;
    color: #1e293b;
  }
`;

// Inject calendar styles into document head
export const injectCalendarStyles = () => {
  if (typeof document === 'undefined') return;
  
  const existingStyle = document.getElementById("rbc-calendar-styles");
  if (existingStyle) return; // Already injected

  const style = document.createElement("style");
  style.id = "rbc-calendar-styles";
  style.textContent = getCalendarStyles();
  document.head.appendChild(style);
};

// Remove calendar styles from document head
export const removeCalendarStyles = () => {
  if (typeof document === 'undefined') return;
  
  const existingStyle = document.getElementById("rbc-calendar-styles");
  if (existingStyle) {
    document.head.removeChild(existingStyle);
  }
};