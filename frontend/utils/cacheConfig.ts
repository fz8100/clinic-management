/**
 * Production-ready cache configuration for optimal performance
 */

export interface CacheConfig {
  staleTime: number;
  cacheTime: number;
  refetchOnWindowFocus: boolean;
  refetchOnMount: boolean | number;
}

/**
 * Cache configurations based on data volatility
 */
export const CACHE_CONFIGS = {
  // High volatility - appointments change frequently during the day
  APPOINTMENTS: {
    staleTime: 2 * 60 * 1000,     // 2 minutes - show cached data quickly
    cacheTime: 5 * 60 * 1000,     // 5 minutes - keep in memory
    refetchOnWindowFocus: true,   // Refresh when user returns to tab
    refetchOnMount: 120,          // Refetch if older than 2 minutes
  },
  
  // Medium volatility - staff data changes occasionally
  STAFF: {
    staleTime: 10 * 60 * 1000,    // 10 minutes
    cacheTime: 30 * 60 * 1000,    // 30 minutes
    refetchOnWindowFocus: false,  // Don't refetch on focus
    refetchOnMount: 600,          // Refetch if older than 10 minutes
  },
  
  // Low volatility - patient data changes less frequently
  PATIENTS: {
    staleTime: 5 * 60 * 1000,     // 5 minutes
    cacheTime: 15 * 60 * 1000,    // 15 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: 300,          // Refetch if older than 5 minutes
  },
  
  // Medium volatility - availability changes during the day
  AVAILABILITY: {
    staleTime: 3 * 60 * 1000,     // 3 minutes
    cacheTime: 10 * 60 * 1000,    // 10 minutes
    refetchOnWindowFocus: true,   // Refresh when user returns
    refetchOnMount: 180,          // Refetch if older than 3 minutes
  },
  
  // Low volatility - settings and configurations
  SETTINGS: {
    staleTime: 30 * 60 * 1000,    // 30 minutes
    cacheTime: 60 * 60 * 1000,    // 1 hour
    refetchOnWindowFocus: false,
    refetchOnMount: 1800,         // Refetch if older than 30 minutes
  },
} as const;

/**
 * Get cache config based on data type and user role
 */
export function getCacheConfig(dataType: keyof typeof CACHE_CONFIGS, userRole?: string): CacheConfig {
  const baseConfig = CACHE_CONFIGS[dataType];
  
  // Admins might need fresher data
  if (['super_admin', 'clinic_admin'].includes(userRole || '')) {
    return {
      ...baseConfig,
      staleTime: Math.max(baseConfig.staleTime * 0.5, 60 * 1000), // Half the stale time, min 1 minute
      refetchOnWindowFocus: dataType === 'APPOINTMENTS' || dataType === 'AVAILABILITY',
    };
  }
  
  return baseConfig;
}

/**
 * Production-ready error boundaries for data fetching
 */
export const DATA_FETCH_CONFIG = {
  // Retry configuration
  retry: (failureCount: number, error: any) => {
    // Don't retry on 4xx errors (client errors)
    if (error?.status >= 400 && error?.status < 500) {
      return false;
    }
    
    // Retry up to 3 times with exponential backoff
    return failureCount < 3;
  },
  
  // Retry delay with exponential backoff
  retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
  
  // Network error handling
  networkMode: 'online' as const,
} as const;