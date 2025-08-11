"use client";

import React, { useState, useMemo, useCallback, Suspense } from "react";
import { FileText, CreditCard, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SubTabItem } from "@/types/patient.types";
import TabContentSkeleton from "@/components/ui/TabContentSkeleton";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

interface InvoicesPaymentsSectionProps {
  patient: any;
  invoicesComponent: React.ReactNode;
  paymentsComponent: React.ReactNode;
  activeSubTab?: string;
  onSubTabChange?: (subTabId: string) => void;
  isLoading?: boolean;
}

// Memoized sub-tabs configuration to prevent re-creation on every render
const subTabs: SubTabItem[] = [
  {
    id: "invoices",
    label: "Invoices",
    icon: <FileText className="h-4 w-4" />,
  },
  {
    id: "payments",
    label: "Payments", 
    icon: <CreditCard className="h-4 w-4" />,
  },
];

const InvoicesPaymentsSection: React.FC<InvoicesPaymentsSectionProps> = React.memo(({
  patient,
  invoicesComponent,
  paymentsComponent,
  activeSubTab = "invoices",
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
      case "invoices":
        return (
          <ErrorBoundary fallback={<div className="text-red-600 p-4">Error loading invoices</div>}>
            <Suspense fallback={<TabContentSkeleton variant="table" rows={5} />}>
              {invoicesComponent}
            </Suspense>
          </ErrorBoundary>
        );
      case "payments":
        return (
          <ErrorBoundary fallback={<div className="text-red-600 p-4">Error loading payments</div>}>
            <Suspense fallback={<TabContentSkeleton variant="cards" rows={4} />}>
              {paymentsComponent}
            </Suspense>
          </ErrorBoundary>
        );
      default:
        return (
          <ErrorBoundary fallback={<div className="text-red-600 p-4">Error loading content</div>}>
            <Suspense fallback={<TabContentSkeleton variant="table" rows={5} />}>
              {invoicesComponent}
            </Suspense>
          </ErrorBoundary>
        );
    }
  }, [currentSubTab, invoicesComponent, paymentsComponent, isLoading]);

  // Memoized tab list for performance
  const tabElements = useMemo(() => 
    subTabs.map((tab, index) => {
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
          aria-label="Financial information tabs"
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
InvoicesPaymentsSection.displayName = 'InvoicesPaymentsSection';

export default InvoicesPaymentsSection;