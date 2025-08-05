"use client";

import { useState, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function usePageLoading() {
  const [isLoading, setIsLoading] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    setIsLoading(true);
    
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [pathname, searchParams]);

  return isLoading;
}

export function useNavigationLoading() {
  const [isNavigating, setIsNavigating] = useState(false);
  
  const startNavigation = () => setIsNavigating(true);
  const endNavigation = () => setIsNavigating(false);
  
  return {
    isNavigating,
    startNavigation,
    endNavigation
  };
}