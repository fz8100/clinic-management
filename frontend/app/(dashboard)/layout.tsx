"use client";

import React from "react";
import { useAppSelector } from "@/hooks/redux";
import {
  selectIsAuthenticated,
  selectAuthInitializing,
} from "@/store/slices/authSlice";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { redirect } from "next/navigation";
import { ErrorBoundary, PageErrorBoundary } from "@/components/error/ErrorBoundary";
import DataPrefetcher from "@/components/optimization/DataPrefetcher";
import PageTransition from "@/components/layout/PageTransition";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isInitializing = useAppSelector(selectAuthInitializing);

  // Show loading while checking authentication state
  if (isInitializing) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Only redirect after initialization is complete and user is not authenticated
  if (!isAuthenticated) {
    redirect("/auth/login");
  }

  return (
    <ErrorBoundary>
      <DataPrefetcher>
        <div className="flex h-screen overflow-hidden">
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0">
            <Header />
            <main className="flex-1 overflow-y-auto custom-scrollbar p-2 sm:p-4">
              <PageErrorBoundary>
                <PageTransition>
                  {children}
                </PageTransition>
              </PageErrorBoundary>
            </main>
          </div>
        </div>
      </DataPrefetcher>
    </ErrorBoundary>
  );
}
