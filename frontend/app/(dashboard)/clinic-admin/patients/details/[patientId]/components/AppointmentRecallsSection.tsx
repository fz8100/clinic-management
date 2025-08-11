"use client";

import React, { useState, useMemo, useCallback, Suspense } from "react";
import { Calendar, Bell, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SubTabItem } from "@/types/patient.types";
import TabContentSkeleton from "@/components/ui/TabContentSkeleton";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

interface AppointmentRecallsSectionProps {
  patient: any;
  appointmentsComponent: React.ReactNode;
  recallsComponent: React.ReactNode;
  activeSubTab?: string;
  onSubTabChange?: (subTabId: string) => void;
  isLoading?: boolean;
}

// Memoized sub-tabs configuration to prevent re-creation on every render
const subTabs: SubTabItem[] = [
  {
    id: "appointments",
    label: "Appointments",
    icon: <Calendar className="h-4 w-4" />,
  },
  {
    id: "recalls",
    label: "Recalls",
    icon: <Bell className="h-4 w-4" />,
  },
];

const AppointmentRecallsSection: React.FC<AppointmentRecallsSectionProps> = React.memo(({
  patient,
  appointmentsComponent,
  recallsComponent,
  activeSubTab = "appointments",
  onSubTabChange,
  isLoading = false
}) => {
  const [currentSubTab, setCurrentSubTab] = useState(activeSubTab);

  // Memoized callback to prevent unnecessary re-renders
  const handleSubTabChange = useCallback((subTabId: string) => {
    if (subTabId === currentSubTab) return; // Avoid unnecessary state updates
    
    setCurrentSubTab(subTabId);
    onSubTabChange?.(subTabId);
  }, [currentSubTab, onSubTabChange]);

  // Memoized keyboard handler for accessibility
  const handleKeyDown = useCallback((event: React.KeyboardEvent, tabId: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleSubTabChange(tabId);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const currentIndex = subTabs.findIndex(tab => tab.id === currentSubTab);
      const nextIndex = event.key === 'ArrowLeft' 
        ? (currentIndex - 1 + subTabs.length) % subTabs.length
        : (currentIndex + 1) % subTabs.length;
      handleSubTabChange(subTabs[nextIndex].id);
    }
  }, [currentSubTab, handleSubTabChange]);

  // Memoized content renderer to prevent unnecessary re-renders
  const renderSubTabContent = useMemo(() => {
    if (isLoading) {
      return (
        <TabContentSkeleton 
          variant="cards" 
          rows={3} 
          showHeader={false}
        />
      );
    }

    switch (currentSubTab) {
      case "appointments":
        return (
          <ErrorBoundary fallback={<div className="text-red-600 p-4">Error loading appointments</div>}>
            <Suspense fallback={<TabContentSkeleton variant="cards" rows={4} />}>
              {appointmentsComponent}
            </Suspense>
          </ErrorBoundary>
        );
      case "recalls":
        return (
          <ErrorBoundary fallback={<div className="text-red-600 p-4">Error loading recalls</div>}>
            <Suspense fallback={<TabContentSkeleton variant="cards" rows={3} />}>
              {recallsComponent}
            </Suspense>
          </ErrorBoundary>
        );
      default:
        return (
          <ErrorBoundary fallback={<div className="text-red-600 p-4">Error loading content</div>}>
            <Suspense fallback={<TabContentSkeleton variant="cards" rows={4} />}>
              {appointmentsComponent}
            </Suspense>
          </ErrorBoundary>
        );
    }
  }, [currentSubTab, appointmentsComponent, recallsComponent, isLoading]);

  // Memoized tab list for performance
  const tabElements = useMemo(() => 
    subTabs.map((tab) => {
      const isActive = currentSubTab === tab.id;
      return (
        <Button
          key={tab.id}
          variant="ghost"
          role="tab"
          tabIndex={isActive ? 0 : -1}
          aria-selected={isActive}
          aria-controls={`${tab.id}-panel`}
          id={`${tab.id}-tab`}
          onClick={() => handleSubTabChange(tab.id)}
          onKeyDown={(e) => handleKeyDown(e, tab.id)}
          className={`flex items-center space-x-2 px-3 py-2 border-b-2 transition-all duration-200 focus:ring-2 focus:ring-blue-500 focus:outline-none ${
            isActive
              ? "border-blue-500 text-blue-600 bg-blue-50/50"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          <div className={`${isActive ? "text-blue-600" : "text-gray-400"}`}>
            {tab.icon}
          </div>
          <span className="font-medium">{tab.label}</span>
          {isLoading && isActive && (
            <Loader2 className="h-3 w-3 animate-spin ml-1" aria-hidden="true" />
          )}
        </Button>
      );
    }), [currentSubTab, handleSubTabChange, handleKeyDown, isLoading]);

  return (
    <div className="space-y-6" role="tabpanel">
      {/* Enhanced Sub-tab Navigation with full accessibility */}
      <div className="border-b border-gray-200">
        <nav 
          className="flex space-x-6" 
          role="tablist"
          aria-label="Appointment and recall management tabs"
        >
          {tabElements}
        </nav>
      </div>

      {/* Sub-tab Content with proper ARIA labeling */}
      <div
        id={`${currentSubTab}-panel`}
        role="tabpanel"
        aria-labelledby={`${currentSubTab}-tab`}
        className="focus:outline-none"
        tabIndex={0}
      >
        {renderSubTabContent}
      </div>
    </div>
  );
});

// Add display name for debugging and React DevTools
AppointmentRecallsSection.displayName = 'AppointmentRecallsSection';

export default AppointmentRecallsSection;