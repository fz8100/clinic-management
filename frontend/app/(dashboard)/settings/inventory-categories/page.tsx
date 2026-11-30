"use client";

import React, { useEffect } from 'react';
import { InventoryCategoriesFormLazy, preloadSettingsComponents } from '@/components/settings/LazySettingsComponents';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function InventoryCategoriesPage() {
  // Preload related components for better UX
  useEffect(() => {
    const cleanup = setTimeout(() => {
      preloadSettingsComponents.consultationTypes();
      preloadSettingsComponents.operatingHours();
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
            <Package className="h-6 w-6 text-teal-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Configure Inventory Categories</h1>
        </div>
        <p className="text-gray-600 text-lg">
          Manage which inventory categories are available in your clinic and set tax rates for each category
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Inventory Categories Configuration</CardTitle>
          <CardDescription>
            Enable or disable inventory categories and set tax percentages. Only enabled categories will be available when creating products.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <InventoryCategoriesFormLazy />
        </CardContent>
      </Card>
    </div>
  );
}