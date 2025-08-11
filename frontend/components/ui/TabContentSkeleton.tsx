"use client";

import React from "react";

interface TabContentSkeletonProps {
  rows?: number;
  showHeader?: boolean;
  headerHeight?: "sm" | "md" | "lg";
  variant?: "list" | "cards" | "table";
}

const TabContentSkeleton: React.FC<TabContentSkeletonProps> = ({
  rows = 3,
  showHeader = true,
  headerHeight = "md",
  variant = "cards"
}) => {
  const headerHeightClasses = {
    sm: "h-4",
    md: "h-6", 
    lg: "h-8"
  };

  const renderListSkeleton = () => (
    <div className="space-y-4">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center space-x-4 p-4 border rounded-lg">
          <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse" />
            <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse" />
          </div>
          <div className="w-20 h-8 bg-gray-200 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );

  const renderCardsSkeleton = () => (
    <div className="space-y-6">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="border rounded-lg p-6 animate-pulse">
          <div className="flex justify-between items-start mb-4">
            <div className="space-y-2">
              <div className="h-5 bg-gray-200 rounded w-48" />
              <div className="h-3 bg-gray-200 rounded w-32" />
            </div>
            <div className="h-6 w-16 bg-gray-200 rounded-full" />
          </div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded w-full" />
            <div className="h-4 bg-gray-200 rounded w-5/6" />
          </div>
          <div className="flex justify-between mt-4 pt-4 border-t">
            <div className="h-3 bg-gray-200 rounded w-24" />
            <div className="h-8 w-20 bg-gray-200 rounded" />
          </div>
        </div>
      ))}
    </div>
  );

  const renderTableSkeleton = () => (
    <div className="overflow-hidden border rounded-lg">
      <div className="px-6 py-4 border-b bg-gray-50">
        <div className="h-4 bg-gray-200 rounded w-32 animate-pulse" />
      </div>
      <div className="divide-y">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="px-6 py-4 flex justify-between items-center">
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse" />
              <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse" />
            </div>
            <div className="space-x-2 flex">
              <div className="w-16 h-6 bg-gray-200 rounded animate-pulse" />
              <div className="w-8 h-8 bg-gray-200 rounded animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4" role="status" aria-label="Loading content">
      {showHeader && (
        <div className="space-y-2">
          <div className={`${headerHeightClasses[headerHeight]} bg-gray-200 rounded w-64 animate-pulse`} />
          <div className="h-3 bg-gray-200 rounded w-96 animate-pulse" />
        </div>
      )}
      
      {variant === "list" && renderListSkeleton()}
      {variant === "cards" && renderCardsSkeleton()}  
      {variant === "table" && renderTableSkeleton()}
      
      <span className="sr-only">Loading...</span>
    </div>
  );
};

export default React.memo(TabContentSkeleton);