"use client";

import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface SOAPErrorHandlerProps {
  error?: Error;
  onRetry?: () => void;
  context?: string;
}

export function SOAPErrorHandler({ 
  error, 
  onRetry, 
  context = "SOAP Template" 
}: SOAPErrorHandlerProps) {
  const router = useRouter();

  const getErrorMessage = (error?: Error): string => {
    if (!error) return 'An unexpected error occurred';
    
    const message = error.message;
    
    // Handle common SOAP template errors with user-friendly messages
    if (message.includes('Cannot read properties of undefined')) {
      if (message.includes('subjective') || message.includes('objective') || 
          message.includes('assessment') || message.includes('plan')) {
        return 'The template data is incomplete or corrupted. This template may need to be recreated.';
      }
      if (message.includes('sections')) {
        return 'The template structure is invalid. Template sections are missing or corrupted.';
      }
      if (message.includes('questions')) {
        return 'Template questions are missing or corrupted. Please check the template configuration.';
      }
      return 'Template data is missing or corrupted. Please try refreshing or select a different template.';
    }
    
    if (message.includes('Cannot convert undefined or null to object')) {
      return 'Template data is not properly loaded. Please try refreshing the page.';
    }
    
    if (message.includes('template')) {
      return 'There was an issue loading the template. Please try selecting a different template or refresh the page.';
    }
    
    // Generic network/API errors
    if (message.includes('Failed to fetch') || message.includes('Network Error')) {
      return 'Unable to connect to the server. Please check your internet connection and try again.';
    }
    
    return message;
  };

  const handleGoHome = () => {
    router.push('/dashboard');
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <Card className="max-w-2xl mx-auto mt-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          {context} Error
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {getErrorMessage(error)}
          </AlertDescription>
        </Alert>

        <div className="bg-blue-50 p-4 rounded-md border border-blue-200">
          <h4 className="font-medium text-blue-900 mb-2">What you can try:</h4>
          <ul className="text-blue-800 text-sm space-y-1">
            <li>• Refresh the page to reload the template data</li>
            <li>• Try selecting a different template</li>
            <li>• Check if you have a stable internet connection</li>
            <li>• Clear your browser cache and cookies</li>
          </ul>
        </div>

        {process.env.NODE_ENV === 'development' && error && (
          <div className="mt-4 p-4 bg-gray-50 rounded-md border">
            <h4 className="font-medium text-sm text-gray-700 mb-2">
              Error Details (Development Mode)
            </h4>
            <pre className="text-xs text-gray-600 whitespace-pre-wrap overflow-x-auto max-h-40 overflow-y-auto">
              {error.stack || error.message}
            </pre>
          </div>
        )}

        <div className="flex gap-2 pt-4 border-t">
          {onRetry && (
            <Button 
              onClick={onRetry}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          )}
          
          <Button
            onClick={handleRefresh}
            size="sm"
            variant="outline"
          >
            Reload Page
          </Button>

          <Button
            onClick={handleGoHome}
            size="sm"
            className="flex items-center gap-2"
          >
            <Home className="h-4 w-4" />
            Go to Dashboard
          </Button>
        </div>

        <div className="text-sm text-gray-500 mt-4 pt-4 border-t">
          <p className="mb-2">If this problem continues, please contact support with:</p>
          <div className="bg-gray-50 p-3 rounded text-xs font-mono">
            <div>Error: {error?.message}</div>
            <div>Time: {new Date().toLocaleString()}</div>
            <div>Context: {context}</div>
            <div>User Agent: {navigator.userAgent.slice(0, 50)}...</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}