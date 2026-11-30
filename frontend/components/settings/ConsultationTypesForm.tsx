"use client";

import React, { memo } from 'react';
import { ShoppingCart } from 'lucide-react';
import {
  useGetClinicConfigurationQuery,
  useUpdateConsultationTypesMutation,
  selectConsultationTypes
} from '@/store/api/clinicConfigurationApi';
import { ConfigurableItemsForm } from './ConfigurableItemsForm';

export const ConsultationTypesForm: React.FC = memo(() => {
  const { data: configurationData, isLoading } = useGetClinicConfigurationQuery();
  const [updateConsultationTypes, { isLoading: isSaving }] = useUpdateConsultationTypesMutation();

  const consultationTypes = selectConsultationTypes(configurationData);

  const handleSubmit = async (data: { enabledItems: any[]; customItems: any[] }) => {
    await updateConsultationTypes({
      enabledTypes: data.enabledItems,
      customTypes: data.customItems
    }).unwrap();
  };

  const formattedData = consultationTypes ? {
    enabledItems: consultationTypes.enabledTypes || [],
    customItems: consultationTypes.customTypes || []
  } : undefined;

  return (
    <ConfigurableItemsForm
      title="Consultation Types"
      itemName="type"
      itemNamePlural="types"
      icon={ShoppingCart}
      data={formattedData}
      isLoading={isLoading}
      isSaving={isSaving}
      onSubmit={handleSubmit}
    />
  );
});

ConsultationTypesForm.displayName = 'ConsultationTypesForm';