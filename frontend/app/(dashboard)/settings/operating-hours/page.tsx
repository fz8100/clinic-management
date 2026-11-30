"use client";

import React, { useEffect } from 'react';
import { OperatingHoursFormLazy, preloadSettingsComponents } from '@/components/settings/LazySettingsComponents';

export default function OperatingHoursPage() {
  // Preload related components
  useEffect(() => {
    const cleanup = setTimeout(() => {
      preloadSettingsComponents.businessDetails();
      preloadSettingsComponents.soapSettings();
    }, 1000);
    
    return () => clearTimeout(cleanup);
  }, []);

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Operating Hours</h1>
        <p className="text-gray-600 mt-1">
          Set your clinic's operating hours. Calendar views will only show time slots within these hours.
        </p>
      </div>
      
      <OperatingHoursFormLazy />
    </div>
  );
}