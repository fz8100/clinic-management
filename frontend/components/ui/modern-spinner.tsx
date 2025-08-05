"use client";

import React from 'react';
import { cn } from '@/lib/utils';

interface SpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'default' | 'dots' | 'pulse' | 'bars' | 'medical';
  className?: string;
  color?: 'primary' | 'success' | 'warning' | 'error' | 'medical';
}

const sizeClasses = {
  xs: 'w-3 h-3',
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
};

const colorClasses = {
  primary: 'text-cyan-500',
  success: 'text-green-500',
  warning: 'text-yellow-500',
  error: 'text-red-500',
  medical: 'text-cyan-600',
};

export const ModernSpinner: React.FC<SpinnerProps> = ({
  size = 'md',
  variant = 'default',
  className,
  color = 'primary'
}) => {
  const baseClass = cn(sizeClasses[size], colorClasses[color], className);

  if (variant === 'default') {
    return (
      <div className={cn("relative", baseClass)}>
        <div className="absolute inset-0 rounded-full border-2 border-current opacity-20"></div>
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-current animate-spin"></div>
      </div>
    );
  }

  if (variant === 'dots') {
    return (
      <div className={cn("flex space-x-1", className)}>
        <div className={cn("rounded-full bg-current animate-bounce", size === 'xs' ? 'w-1 h-1' : size === 'sm' ? 'w-1.5 h-1.5' : size === 'md' ? 'w-2 h-2' : size === 'lg' ? 'w-3 h-3' : 'w-4 h-4', colorClasses[color])} style={{ animationDelay: '0ms' }}></div>
        <div className={cn("rounded-full bg-current animate-bounce", size === 'xs' ? 'w-1 h-1' : size === 'sm' ? 'w-1.5 h-1.5' : size === 'md' ? 'w-2 h-2' : size === 'lg' ? 'w-3 h-3' : 'w-4 h-4', colorClasses[color])} style={{ animationDelay: '150ms' }}></div>
        <div className={cn("rounded-full bg-current animate-bounce", size === 'xs' ? 'w-1 h-1' : size === 'sm' ? 'w-1.5 h-1.5' : size === 'md' ? 'w-2 h-2' : size === 'lg' ? 'w-3 h-3' : 'w-4 h-4', colorClasses[color])} style={{ animationDelay: '300ms' }}></div>
      </div>
    );
  }

  if (variant === 'pulse') {
    return (
      <div className={cn("rounded-full bg-current animate-pulse", baseClass)}></div>
    );
  }

  if (variant === 'bars') {
    return (
      <div className={cn("flex space-x-1", className)}>
        <div className={cn("bg-current animate-pulse", size === 'xs' ? 'w-0.5 h-2' : size === 'sm' ? 'w-0.5 h-3' : size === 'md' ? 'w-1 h-4' : size === 'lg' ? 'w-1 h-6' : 'w-1.5 h-8', colorClasses[color])} style={{ animationDelay: '0ms' }}></div>
        <div className={cn("bg-current animate-pulse", size === 'xs' ? 'w-0.5 h-2' : size === 'sm' ? 'w-0.5 h-3' : size === 'md' ? 'w-1 h-4' : size === 'lg' ? 'w-1 h-6' : 'w-1.5 h-8', colorClasses[color])} style={{ animationDelay: '150ms' }}></div>
        <div className={cn("bg-current animate-pulse", size === 'xs' ? 'w-0.5 h-2' : size === 'sm' ? 'w-0.5 h-3' : size === 'md' ? 'w-1 h-4' : size === 'lg' ? 'w-1 h-6' : 'w-1.5 h-8', colorClasses[color])} style={{ animationDelay: '300ms' }}></div>
      </div>
    );
  }

  if (variant === 'medical') {
    return (
      <div className={cn("relative", baseClass)}>
        <div className="absolute inset-0 rounded-full border-2 border-cyan-200"></div>
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-cyan-500 border-r-cyan-500 animate-spin"></div>
        <div className="absolute inset-2 rounded-full border-2 border-transparent border-b-cyan-400 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
      </div>
    );
  }

  return null;
};

// Loading overlay component
interface LoadingOverlayProps {
  isLoading: boolean;
  message?: string;
  children: React.ReactNode;
  variant?: SpinnerProps['variant'];
  size?: SpinnerProps['size'];
  className?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isLoading,
  message = 'Loading...',
  children,
  variant = 'medical',
  size = 'lg',
  className
}) => {
  return (
    <div className={cn("relative", className)}>
      {children}
      {isLoading && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-lg">
          <div className="text-center space-y-4">
            <ModernSpinner variant={variant} size={size} color="medical" />
            <p className="text-gray-700 font-medium animate-pulse">{message}</p>
          </div>
        </div>
      )}
    </div>
  );
};

// Inline loading component
interface InlineLoadingProps {
  message?: string;
  variant?: SpinnerProps['variant'];
  size?: SpinnerProps['size'];
  className?: string;
}

export const InlineLoading: React.FC<InlineLoadingProps> = ({
  message = 'Loading...',
  variant = 'default',
  size = 'sm',
  className
}) => {
  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <ModernSpinner variant={variant} size={size} color="medical" />
      <span className="text-gray-600 text-sm animate-pulse">{message}</span>
    </div>
  );
};

export default ModernSpinner;