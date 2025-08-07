"use client";

import React, { Component, ReactNode } from "react";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  isRetrying: boolean;
}

/**
 * Navigation-specific error boundary that handles hydration errors
 * and provides better UX for navigation-related failures
 */
export class NavigationErrorBoundary extends Component<Props, State> {
  private retryTimeout: NodeJS.Timeout | null = null;

  public state: State = {
    hasError: false,
    isRetrying: false,
  };

  public static getDerivedStateFromError(): State {
    return { hasError: true, isRetrying: false };
  }

  public componentDidCatch(error: Error) {
    console.error("NavigationErrorBoundary caught an error:", error);
    
    // Auto-retry for common hydration errors
    if (this.isHydrationError(error)) {
      this.autoRetry();
    }
  }

  private isHydrationError(error: Error): boolean {
    const hydrationErrorMessages = [
      "Cannot read properties of undefined",
      "Cannot read properties of null",
      "clinicId",
      "user",
      "auth",
      "Hydration",
      "expected server HTML",
    ];

    return hydrationErrorMessages.some(msg => 
      error.message.toLowerCase().includes(msg.toLowerCase()) ||
      error.stack?.toLowerCase().includes(msg.toLowerCase())
    );
  }

  private autoRetry = () => {
    if (this.state.isRetrying) return;

    this.setState({ isRetrying: true });

    this.retryTimeout = setTimeout(() => {
      this.setState({ hasError: false, isRetrying: false });
    }, 1000); // Wait 1 second before retrying
  };

  private handleManualRetry = () => {
    this.setState({ hasError: false, isRetrying: false });
  };

  private handleRefreshPage = () => {
    window.location.reload();
  };

  public componentWillUnmount() {
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
    }
  }

  public render() {
    if (this.state.isRetrying) {
      return (
        <div className="min-h-[200px] flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Retrying...</p>
          </div>
        </div>
      );
    }

    if (this.state.hasError) {
      return (
        <div className="min-h-[300px] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-lg border border-orange-200 shadow-sm p-6 text-center">
            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6 text-orange-600" />
            </div>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Page Loading Error
            </h3>
            
            <p className="text-gray-600 mb-6 text-sm">
              This page encountered a loading error. This sometimes happens during navigation.
            </p>

            <div className="space-y-3">
              <Button
                onClick={this.handleManualRetry}
                className="w-full"
                variant="outline"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
              
              <Button
                onClick={this.handleRefreshPage}
                className="w-full"
                variant="default"
              >
                Refresh Page
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default NavigationErrorBoundary;