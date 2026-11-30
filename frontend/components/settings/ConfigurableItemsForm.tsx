"use client";

import React, { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Plus, Trash2, Save, Percent, LucideIcon } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useToast } from '@/hooks/useToast';
import { VirtualizedItemList, useVirtualization } from './VirtualizedItemList';

// Generic item type
export interface ConfigurableItem {
  id: string;
  name: string;
  enabled: boolean;
  taxPercentage: number;
  isDefault?: boolean;
}

// Generic form data type
interface ConfigurableItemsData {
  enabledItems: ConfigurableItem[];
  customItems: ConfigurableItem[];
}

// Props for the reusable component
interface ConfigurableItemsFormProps {
  title: string;
  itemName: string; // "category" or "type"
  itemNamePlural: string; // "categories" or "types"
  icon: LucideIcon;
  data: ConfigurableItemsData | undefined;
  isLoading: boolean;
  isSaving: boolean;
  onSubmit: (data: ConfigurableItemsData) => Promise<void>;
}

// Type for form data that matches API expectations
interface FormSubmissionData {
  enabledItems: ConfigurableItem[];
  customItems: ConfigurableItem[];
}

// Schema factory for performance
const createConfigurableItemSchema = () => z.object({
  enabledItems: z.array(z.object({
    id: z.string(),
    name: z.string().min(1, 'Name is required'),
    enabled: z.boolean(),
    taxPercentage: z.number().min(0, 'Tax must be 0 or greater').max(100, 'Tax cannot exceed 100%'),
    isDefault: z.boolean().optional()
  })),
  customItems: z.array(z.object({
    id: z.string(),
    name: z.string().min(1, 'Name is required'),
    enabled: z.boolean(),
    taxPercentage: z.number().min(0, 'Tax must be 0 or greater').max(100, 'Tax cannot exceed 100%'),
    isDefault: z.boolean().optional()
  }))
});

// Performance monitoring hook
const usePerformanceMonitor = (componentName: string) => {
  useEffect(() => {
    const startTime = performance.now();
    return () => {
      const endTime = performance.now();
      if (process.env.NODE_ENV === 'development') {
        console.log(`${componentName} render time: ${(endTime - startTime).toFixed(2)}ms`);
      }
    };
  });
};

// Memoized Item Card Component
const ItemCard = memo<{
  item: ConfigurableItem;
  index: number;
  itemName: string;
  onEnabledChange: (index: number, value: boolean) => void;
  onTaxChange: (index: number, value: number) => void;
  onRemove?: (index: number) => void;
  isCustom?: boolean;
}>(({ item, index, itemName, onEnabledChange, onTaxChange, onRemove, isCustom = false }) => (
  <Card className="p-4">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4 flex-1">
        <Checkbox
          checked={item.enabled}
          onCheckedChange={(checked) => onEnabledChange(index, !!checked)}
          className="data-[state=checked]:bg-teal-600 data-[state=checked]:border-teal-600"
        />
        <div className="flex-1">
          <Label className="text-base font-medium">{item.name}</Label>
          <p className="text-sm text-gray-500">{isCustom ? 'Custom' : 'Default'} {itemName}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 min-w-[120px]">
        <Percent className="h-4 w-4 text-gray-400" />
        <Input
          type="number"
          min="0"
          max="100"
          step="0.1"
          value={item.taxPercentage}
          onChange={(e) => onTaxChange(index, parseFloat(e.target.value) || 0)}
          disabled={!item.enabled}
          className="w-20 text-center"
        />
        <span className="text-sm text-gray-500">%</span>
      </div>
      {isCustom && onRemove && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onRemove(index)}
          className="text-red-600 hover:text-red-700 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  </Card>
));

ItemCard.displayName = 'ItemCard';

export const ConfigurableItemsForm: React.FC<ConfigurableItemsFormProps> = memo(({
  title,
  itemName,
  itemNamePlural,
  icon: Icon,
  data,
  isLoading,
  isSaving,
  onSubmit
}) => {
  usePerformanceMonitor(`ConfigurableItemsForm-${itemName}`);
  
  const { toast } = useToast();
  const [customItemName, setCustomItemName] = useState('');
  const [customItemTax, setCustomItemTax] = useState(8.0);

  // Memoized schema to prevent recreation on every render
  const schema = useMemo(() => createConfigurableItemSchema(), []);
  type FormData = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isDirty },
    reset
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      enabledItems: [],
      customItems: []
    }
  });

  const watchedData = watch();

  // Initialize form when data is loaded
  useEffect(() => {
    if (data) {
      reset({
        enabledItems: data.enabledItems || [],
        customItems: data.customItems || []
      });
    }
  }, [data, reset]);

  // Memoized event handlers for performance
  const handleEnabledItemChange = useCallback((index: number, field: keyof ConfigurableItem, value: any) => {
    const updatedItems = [...watchedData.enabledItems];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setValue('enabledItems', updatedItems, { shouldDirty: true });
  }, [watchedData.enabledItems, setValue]);

  const handleCustomItemChange = useCallback((index: number, field: keyof ConfigurableItem, value: any) => {
    const updatedItems = [...watchedData.customItems];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setValue('customItems', updatedItems, { shouldDirty: true });
  }, [watchedData.customItems, setValue]);

  // Optimized handlers for ItemCard
  const handleEnabledChange = useCallback((index: number, enabled: boolean) => {
    handleEnabledItemChange(index, 'enabled', enabled);
  }, [handleEnabledItemChange]);

  const handleTaxChange = useCallback((index: number, taxPercentage: number) => {
    handleEnabledItemChange(index, 'taxPercentage', taxPercentage);
  }, [handleEnabledItemChange]);

  const handleCustomEnabledChange = useCallback((index: number, enabled: boolean) => {
    handleCustomItemChange(index, 'enabled', enabled);
  }, [handleCustomItemChange]);

  const handleCustomTaxChange = useCallback((index: number, taxPercentage: number) => {
    handleCustomItemChange(index, 'taxPercentage', taxPercentage);
  }, [handleCustomItemChange]);

  // Memoized existing names for validation
  const existingNames = useMemo(() => [
    ...watchedData.enabledItems.map(item => item.name.toLowerCase()),
    ...watchedData.customItems.map(item => item.name.toLowerCase())
  ], [watchedData.enabledItems, watchedData.customItems]);

  // Virtualization hooks
  const enabledItemsVirtual = useVirtualization(watchedData.enabledItems.length);
  const customItemsVirtual = useVirtualization(watchedData.customItems.length);

  const addCustomItem = useCallback(() => {
    if (!customItemName.trim()) {
      toast.error(`Please enter a ${itemName} name`);
      return;
    }

    // Check if item already exists using memoized names
    if (existingNames.includes(customItemName.toLowerCase())) {
      toast.error(`A ${itemName} with this name already exists`);
      return;
    }

    const newItem: ConfigurableItem = {
      id: customItemName.toLowerCase().replace(/\s+/g, '_') + '_' + uuidv4().slice(0, 8),
      name: customItemName,
      enabled: true,
      taxPercentage: customItemTax,
      isDefault: false
    };

    setValue('customItems', [...watchedData.customItems, newItem], { shouldDirty: true });
    setCustomItemName('');
    setCustomItemTax(8.0);
    toast.success(`Custom ${itemName} added`);
  }, [customItemName, customItemTax, itemName, toast, existingNames, watchedData.customItems, setValue]);

  const removeCustomItem = useCallback((index: number) => {
    const updatedItems = watchedData.customItems.filter((_, i) => i !== index);
    setValue('customItems', updatedItems, { shouldDirty: true });
    toast.success(`${itemName.charAt(0).toUpperCase() + itemName.slice(1)} removed`);
  }, [watchedData.customItems, setValue, toast, itemName]);

  const handleFormSubmit = useCallback(async (formData: FormData) => {
    try {
      await onSubmit(formData);
      toast.success(`${title} updated successfully`);
    } catch (error: any) {
      console.error(`Update ${itemNamePlural} error:`, error);
      toast.error(error?.data?.message || `Failed to update ${itemNamePlural}`);
    }
  }, [onSubmit, title, toast, itemNamePlural]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-8">
      {/* Default Items */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Icon className="h-5 w-5 text-teal-600" />
          <h3 className="text-lg font-semibold text-gray-900">Default {itemNamePlural.charAt(0).toUpperCase() + itemNamePlural.slice(1)}</h3>
        </div>
        {enabledItemsVirtual.shouldVirtualize ? (
          <VirtualizedItemList
            items={watchedData.enabledItems}
            itemName={itemName}
            onEnabledChange={handleEnabledChange}
            onTaxChange={handleTaxChange}
            isCustom={false}
            ItemCardComponent={ItemCard}
          />
        ) : (
          <div className="grid gap-4">
            {watchedData.enabledItems.map((item, index) => (
              <ItemCard
                key={item.id}
                item={item}
                index={index}
                itemName={itemName}
                onEnabledChange={handleEnabledChange}
                onTaxChange={handleTaxChange}
                isCustom={false}
              />
            ))}
          </div>
        )}
      </div>

      <Separator />

      {/* Custom Items */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Plus className="h-5 w-5 text-teal-600" />
          <h3 className="text-lg font-semibold text-gray-900">Custom {itemNamePlural.charAt(0).toUpperCase() + itemNamePlural.slice(1)}</h3>
        </div>
        
        {/* Add New Item */}
        <Card className="p-4 mb-4 bg-gray-50">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Label htmlFor="customItemName" className="text-sm font-medium">
                {itemName.charAt(0).toUpperCase() + itemName.slice(1)} Name
              </Label>
              <Input
                id="customItemName"
                value={customItemName}
                onChange={(e) => setCustomItemName(e.target.value)}
                placeholder={`Enter ${itemName} name`}
                className="mt-1"
              />
            </div>
            <div className="flex items-center gap-2 min-w-[120px]">
              <Label className="text-sm font-medium">Tax %</Label>
              <Input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={customItemTax}
                onChange={(e) => setCustomItemTax(parseFloat(e.target.value) || 0)}
                className="w-20 text-center"
              />
            </div>
            <Button type="button" onClick={addCustomItem} className="bg-teal-600 hover:bg-teal-700">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </Card>

        {/* Existing Custom Items */}
        {watchedData.customItems.length > 0 ? (
          customItemsVirtual.shouldVirtualize ? (
            <VirtualizedItemList
              items={watchedData.customItems}
              itemName={itemName}
              onEnabledChange={handleCustomEnabledChange}
              onTaxChange={handleCustomTaxChange}
              onRemove={removeCustomItem}
              isCustom={true}
              ItemCardComponent={ItemCard}
            />
          ) : (
            <div className="grid gap-4">
              {watchedData.customItems.map((item, index) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  index={index}
                  itemName={itemName}
                  onEnabledChange={handleCustomEnabledChange}
                  onTaxChange={handleCustomTaxChange}
                  onRemove={removeCustomItem}
                  isCustom={true}
                />
              ))}
            </div>
          )
        ) : (
          <Alert>
            <AlertDescription>
              No custom {itemNamePlural} added yet. Use the form above to add your own {itemNamePlural}.
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Save Button */}
      <div className="flex justify-end pt-6">
        <Button
          type="submit"
          disabled={isSaving || !isDirty}
          className="bg-teal-600 hover:bg-teal-700 disabled:opacity-50"
        >
          {isSaving ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save {itemNamePlural.charAt(0).toUpperCase() + itemNamePlural.slice(1)}
            </>
          )}
        </Button>
      </div>

      {Object.keys(errors).length > 0 && (
        <Alert className="mt-4">
          <AlertDescription>
            Please fix the validation errors above before saving.
          </AlertDescription>
        </Alert>
      )}
    </form>
  );
});

ConfigurableItemsForm.displayName = 'ConfigurableItemsForm';