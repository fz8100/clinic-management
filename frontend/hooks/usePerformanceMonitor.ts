"use client";

import { useEffect, useRef, useCallback } from 'react';

interface PerformanceMetrics {
  componentName: string;
  renderTime: number;
  mountTime?: number;
  updateCount: number;
  lastUpdate: number;
}

interface PerformanceMonitorOptions {
  enabled?: boolean;
  logToConsole?: boolean;
  threshold?: number; // Log only if render time exceeds threshold (ms)
}

/**
 * Custom hook for monitoring component performance metrics
 * Tracks render times, update counts, and provides optimization insights
 */
export const usePerformanceMonitor = (
  componentName: string,
  dependencies: any[] = [],
  options: PerformanceMonitorOptions = {}
) => {
  const {
    enabled = process.env.NODE_ENV === 'development',
    logToConsole = false,
    threshold = 16 // 60fps = 16.67ms per frame
  } = options;

  const renderStartTime = useRef<number>(0);
  const mountTime = useRef<number | null>(null);
  const updateCount = useRef<number>(0);
  const metricsRef = useRef<PerformanceMetrics>({
    componentName,
    renderTime: 0,
    updateCount: 0,
    lastUpdate: 0
  });

  // Mark render start
  if (enabled && typeof performance !== 'undefined') {
    renderStartTime.current = performance.now();
  }

  useEffect(() => {
    if (!enabled || typeof performance === 'undefined') return;

    const renderTime = performance.now() - renderStartTime.current;
    const now = Date.now();

    // Track mount time on first render
    if (mountTime.current === null) {
      mountTime.current = renderTime;
      metricsRef.current.mountTime = renderTime;
    }

    // Update metrics
    updateCount.current += 1;
    metricsRef.current = {
      ...metricsRef.current,
      renderTime,
      updateCount: updateCount.current,
      lastUpdate: now
    };

    // Performance tracking (logging removed for production)
    if (enabled && logToConsole && renderTime > threshold) {
      // Logging disabled for production deployment
    }
  }, dependencies);

  // Memoized function to get current metrics
  const getMetrics = useCallback((): PerformanceMetrics => {
    return { ...metricsRef.current };
  }, []);

  // Memoized function to reset metrics
  const resetMetrics = useCallback(() => {
    updateCount.current = 0;
    mountTime.current = null;
    metricsRef.current = {
      componentName,
      renderTime: 0,
      updateCount: 0,
      lastUpdate: 0
    };
  }, [componentName]);

  // Memoized function to measure async operations
  const measureAsync = useCallback(async <T>(
    operationName: string,
    operation: () => Promise<T>
  ): Promise<T> => {
    if (!enabled || typeof performance === 'undefined') {
      return operation();
    }

    const startTime = performance.now();
    try {
      const result = await operation();
      const duration = performance.now() - startTime;
      
      // Performance tracking (logging disabled for production)
      
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      // Error tracking (logging disabled for production)
      throw error;
    }
  }, [enabled, logToConsole, threshold, componentName]);

  return {
    getMetrics,
    resetMetrics,
    measureAsync,
    isEnabled: enabled
  };
};

/**
 * Hook for monitoring bundle size and code splitting opportunities
 */
export const useBundleOptimization = (componentName: string) => {
  const dynamicImports = useRef<Map<string, number>>(new Map());

  const trackDynamicImport = useCallback(async (
    importName: string,
    importFn: () => Promise<any>
  ) => {
    if (typeof performance === 'undefined') {
      return importFn();
    }

    const startTime = performance.now();
    try {
      const result = await importFn();
      const loadTime = performance.now() - startTime;
      
      dynamicImports.current.set(importName, loadTime);
      
      // Dynamic import tracking (logging disabled for production)
      
      return result;
    } catch (error) {
      // Error tracking (logging disabled for production)
      throw error;
    }
  }, []);

  const getBundleMetrics = useCallback(() => {
    return {
      componentName,
      dynamicImports: Object.fromEntries(dynamicImports.current),
      totalImports: dynamicImports.current.size
    };
  }, [componentName]);

  return {
    trackDynamicImport,
    getBundleMetrics
  };
};

export default usePerformanceMonitor;