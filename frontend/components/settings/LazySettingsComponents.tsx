"use client";

import { lazy, Suspense, ComponentType } from 'react';
import { Loader2 } from 'lucide-react';

// Lazy load settings components
export const LazyInventoryCategoriesForm = lazy(() => 
  import('./InventoryCategoriesForm').then(module => ({ 
    default: module.InventoryCategoriesForm 
  }))
);

export const LazyConsultationTypesForm = lazy(() => 
  import('./ConsultationTypesForm').then(module => ({ 
    default: module.ConsultationTypesForm 
  }))
);

export const LazyOperatingHoursForm = lazy(() => 
  import('./OperatingHoursForm').then(module => ({ 
    default: module.default 
  }))
);

export const LazyBusinessDetailsForm = lazy(() => 
  import('./BusinessDetailsForm').then(module => ({ 
    default: module.default 
  }))
);

export const LazySOAPSettings = lazy(() => 
  import('./SOAPSettings').then(module => ({ 
    default: module.default 
  }))
);

// Loading component with better UX
const SettingsLoadingSpinner = ({ text = "Loading..." }: { text?: string }) => (
  <div className="flex flex-col items-center justify-center py-12 space-y-4">
    <div className="relative">
      <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      <div className="absolute inset-0 h-8 w-8 rounded-full border-2 border-teal-100"></div>
    </div>
    <p className="text-sm text-gray-600 font-medium">{text}</p>
    <div className="w-32 h-1 bg-gray-200 rounded-full overflow-hidden">
      <div className="h-full bg-teal-600 rounded-full animate-pulse"></div>
    </div>
  </div>
);

// Higher-order component for lazy loading with error boundary
const withLazyLoading = <P extends object>(
  LazyComponent: ComponentType<P>,
  loadingText?: string
) => {
  const WrappedComponent = (props: P) => (
    <Suspense fallback={<SettingsLoadingSpinner text={loadingText} />}>
      <LazyComponent {...props} />
    </Suspense>
  );
  
  WrappedComponent.displayName = `LazyLoaded(${LazyComponent.displayName || 'Component'})`;
  return WrappedComponent;
};

// Pre-configured lazy components with appropriate loading messages
export const InventoryCategoriesFormLazy = withLazyLoading(
  LazyInventoryCategoriesForm, 
  "Loading inventory categories..."
);

export const ConsultationTypesFormLazy = withLazyLoading(
  LazyConsultationTypesForm, 
  "Loading consultation types..."
);

export const OperatingHoursFormLazy = withLazyLoading(
  LazyOperatingHoursForm, 
  "Loading operating hours..."
);

export const BusinessDetailsFormLazy = withLazyLoading(
  LazyBusinessDetailsForm, 
  "Loading business details..."
);

export const SOAPSettingsLazy = withLazyLoading(
  LazySOAPSettings, 
  "Loading SOAP settings..."
);

// Preload function for better UX
export const preloadSettingsComponents = {
  inventoryCategories: () => import('./InventoryCategoriesForm'),
  consultationTypes: () => import('./ConsultationTypesForm'),
  operatingHours: () => import('./OperatingHoursForm'),
  businessDetails: () => import('./BusinessDetailsForm'),
  soapSettings: () => import('./SOAPSettings'),
};

// Utility to preload all settings components
export const preloadAllSettings = () => {
  if (typeof window !== 'undefined') {
    // Only preload in browser and when user is likely to navigate to settings
    const preloadTimeout = setTimeout(() => {
      Object.values(preloadSettingsComponents).forEach(preload => {
        preload().catch(() => {
          // Silently fail - user will see loading state if needed
        });
      });
    }, 2000); // Preload after 2 seconds of page load

    return () => clearTimeout(preloadTimeout);
  }
};