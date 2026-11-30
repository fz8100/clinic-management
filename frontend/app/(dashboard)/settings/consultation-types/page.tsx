"use client";

import React, { useEffect } from 'react';
import { ConsultationTypesFormLazy, preloadSettingsComponents } from '@/components/settings/LazySettingsComponents';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShoppingCart, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function ConsultationTypesPage() {
  // Preload related components for better UX
  useEffect(() => {
    const cleanup = setTimeout(() => {
      preloadSettingsComponents.inventoryCategories();
      preloadSettingsComponents.businessDetails();
    }, 1000);
    
    return () => clearTimeout(cleanup);
  }, []);

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Link href="/settings">
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Settings
            </Button>
          </Link>
        </div>
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-teal-100 rounded-lg">
            <ShoppingCart className="h-6 w-6 text-teal-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Configure Consultation Types</h1>
        </div>
        <p className="text-gray-600 text-lg">
          Manage available consultation types and set tax rates for appointments and services
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Consultation Types Configuration</CardTitle>
          <CardDescription>
            Enable or disable consultation types and set tax percentages. These will be available when creating appointments and invoices.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ConsultationTypesFormLazy />
        </CardContent>
      </Card>
    </div>
  );
}