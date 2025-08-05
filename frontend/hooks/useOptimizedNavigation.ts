"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState, useTransition, useCallback, useEffect } from "react";
import { preloadComponents } from "@/components/lazy/LazyComponents";

interface NavigationState {
  isNavigating: boolean;
  currentPath: string;
  previousPath: string | null;
  navigationHistory: string[];
}

export function useOptimizedNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  
  const [navigationState, setNavigationState] = useState<NavigationState>({
    isNavigating: false,
    currentPath: pathname,
    previousPath: null,
    navigationHistory: [pathname]
  });

  // Update navigation state when pathname changes
  useEffect(() => {
    setNavigationState(prev => ({
      ...prev,
      previousPath: prev.currentPath,
      currentPath: pathname,
      navigationHistory: [...prev.navigationHistory.slice(-9), pathname], // Keep last 10 paths
      isNavigating: false
    }));
  }, [pathname]);

  // Preload component based on path
  const preloadComponent = useCallback((path: string) => {
    const componentMap: Record<string, keyof typeof preloadComponents> = {
      '/clinic-admin': 'dashboard',
      '/clinic-admin/appointments': 'appointments',
      '/clinic-admin/patients': 'patients',
      '/clinic-admin/staff': 'staff',
      '/clinic-admin/inventory': 'inventory'
    };

    const componentKey = componentMap[path] || componentMap[path.split('/').slice(0, 3).join('/')];
    if (componentKey && preloadComponents[componentKey]) {
      preloadComponents[componentKey]();
    }
  }, []);

  // Optimized navigation function
  const navigateTo = useCallback((
    path: string, 
    options: {
      replace?: boolean;
      preload?: boolean;
      smooth?: boolean;
    } = {}
  ) => {
    const { replace = false, preload = true, smooth = true } = options;

    // Preload the component if requested
    if (preload) {
      preloadComponent(path);
    }

    setNavigationState(prev => ({ ...prev, isNavigating: true }));

    startTransition(() => {
      if (replace) {
        router.replace(path);
      } else {
        router.push(path);
      }
    });
  }, [router, preloadComponent]);

  // Navigate back with optimization
  const navigateBack = useCallback(() => {
    const previousPath = navigationState.previousPath;
    if (previousPath && previousPath !== pathname) {
      navigateTo(previousPath, { replace: false });
    } else {
      router.back();
    }
  }, [navigateTo, navigationState.previousPath, pathname, router]);

  // Navigate forward in history
  const navigateForward = useCallback(() => {
    router.forward();
  }, [router]);

  // Check if can go back
  const canGoBack = navigationState.navigationHistory.length > 1;

  // Get navigation suggestions based on history
  const getNavigationSuggestions = useCallback(() => {
    const history = navigationState.navigationHistory;
    const uniquePaths = Array.from(new Set(history)).slice(-5); // Last 5 unique paths
    return uniquePaths.filter(path => path !== pathname);
  }, [navigationState.navigationHistory, pathname]);

  return {
    // State
    isNavigating: navigationState.isNavigating || isPending,
    currentPath: navigationState.currentPath,
    previousPath: navigationState.previousPath,
    canGoBack,
    
    // Actions
    navigateTo,
    navigateBack,
    navigateForward,
    preloadComponent,
    
    // Utilities  
    getNavigationSuggestions
  };
}

// Hook for optimized inner navigation (forms, modals, etc.)
export function useInnerNavigation() {
  const [activeStep, setActiveStep] = useState(0);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nextStep = useCallback(() => {
    setActiveStep(prev => prev + 1);
  }, []);

  const previousStep = useCallback(() => {
    setActiveStep(prev => Math.max(0, prev - 1));
  }, []);

  const goToStep = useCallback((step: number) => {
    setActiveStep(step);
  }, []);

  const updateFormData = useCallback((data: Record<string, any>) => {
    setFormData(prev => ({ ...prev, ...data }));
  }, []);

  const resetForm = useCallback(() => {
    setActiveStep(0);
    setFormData({});
    setIsSubmitting(false);
  }, []);

  return {
    // State
    activeStep,
    formData,
    isSubmitting,
    
    // Actions
    nextStep,
    previousStep,
    goToStep,
    updateFormData,
    resetForm,
    setIsSubmitting
  };
}

// Hook for breadcrumb navigation
export function useBreadcrumbNavigation(basePath: string) {
  const pathname = usePathname();
  const { navigateTo } = useOptimizedNavigation();

  const getBreadcrumbs = useCallback(() => {
    const pathSegments = pathname.replace(basePath, '').split('/').filter(Boolean);
    const breadcrumbs = [{ label: 'Home', path: basePath }];

    let currentPath = basePath;
    pathSegments.forEach((segment, index) => {
      currentPath += `/${segment}`;
      
      // Convert segment to readable label
      const label = segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' ');
      
      breadcrumbs.push({
        label,
        path: currentPath,
        isLast: index === pathSegments.length - 1
      });
    });

    return breadcrumbs;
  }, [pathname, basePath]);

  const navigateToBreadcrumb = useCallback((path: string) => {
    navigateTo(path);
  }, [navigateTo]);

  return {
    breadcrumbs: getBreadcrumbs(),
    navigateToBreadcrumb
  };
}