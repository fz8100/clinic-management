"use client";

import { useAppSelector } from "./redux";
import { selectIsAuthenticated, selectAuthInitializing, selectCurrentUser } from "@/store/slices/authSlice";

/**
 * Hook to determine if auth state is ready for data fetching
 * Prevents race conditions during hydration and navigation
 */
export const useAuthStateReady = () => {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isInitializing = useAppSelector(selectAuthInitializing);
  const user = useAppSelector(selectCurrentUser);

  // Auth state is ready when:
  // 1. Not initializing
  // 2. User is authenticated
  // 3. User data is available
  // 4. Clinic ID is available (for clinic-specific queries)
  const isReady = !isInitializing && isAuthenticated && !!user && !!user.clinicId;
  
  return {
    isReady,
    isInitializing,
    isAuthenticated,
    user,
    clinicId: user?.clinicId,
  };
};