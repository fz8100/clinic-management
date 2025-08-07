import React from 'react';
import { useSmartPrefetch } from '@/hooks/useSmartPrefetch';

interface SmartPrefetcherProps {
  children: React.ReactNode;
}

export const SmartPrefetcher: React.FC<SmartPrefetcherProps> = ({ children }) => {
  // Initialize smart prefetching
  useSmartPrefetch();
  
  return <>{children}</>;
};