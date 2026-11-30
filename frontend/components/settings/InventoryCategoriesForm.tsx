"use client";

import React, { memo } from 'react';
import { Package } from 'lucide-react';
import {
  useGetClinicConfigurationQuery,
  useUpdateInventoryCategoriesMutation,
  selectInventoryCategories
} from '@/store/api/clinicConfigurationApi';
import { ConfigurableItemsForm } from './ConfigurableItemsForm';

export const InventoryCategoriesForm: React.FC = memo(() => {
  const { data: configurationData, isLoading } = useGetClinicConfigurationQuery();
  const [updateInventoryCategories, { isLoading: isSaving }] = useUpdateInventoryCategoriesMutation();

  const inventoryCategories = selectInventoryCategories(configurationData);

  const handleSubmit = async (data: { enabledItems: any[]; customItems: any[] }) => {
    await updateInventoryCategories({
      enabledCategories: data.enabledItems,
      customCategories: data.customItems
    }).unwrap();
  };

  const formattedData = inventoryCategories ? {
    enabledItems: inventoryCategories.enabledCategories || [],
    customItems: inventoryCategories.customCategories || []
  } : undefined;

  return (
    <ConfigurableItemsForm
      title="Inventory Categories"
      itemName="category"
      itemNamePlural="categories"
      icon={Package}
      data={formattedData}
      isLoading={isLoading}
      isSaving={isSaving}
      onSubmit={handleSubmit}
    />
  );
});

InventoryCategoriesForm.displayName = 'InventoryCategoriesForm';