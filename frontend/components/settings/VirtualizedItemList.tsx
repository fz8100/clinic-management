"use client";

import React, { memo, useMemo } from 'react';
import { FixedSizeList as List, ListChildComponentProps } from 'react-window';
import { ConfigurableItem } from './ConfigurableItemsForm';

interface VirtualizedItemListProps {
  items: ConfigurableItem[];
  itemName: string;
  onEnabledChange: (index: number, enabled: boolean) => void;
  onTaxChange: (index: number, taxPercentage: number) => void;
  onRemove?: (index: number) => void;
  isCustom: boolean;
  ItemCardComponent: React.ComponentType<{
    item: ConfigurableItem;
    index: number;
    itemName: string;
    onEnabledChange: (index: number, value: boolean) => void;
    onTaxChange: (index: number, value: number) => void;
    onRemove?: (index: number) => void;
    isCustom?: boolean;
  }>;
}

interface VirtualizedItemProps extends ListChildComponentProps {
  data: {
    items: ConfigurableItem[];
    itemName: string;
    onEnabledChange: (index: number, enabled: boolean) => void;
    onTaxChange: (index: number, taxPercentage: number) => void;
    onRemove?: (index: number) => void;
    isCustom: boolean;
    ItemCardComponent: VirtualizedItemListProps['ItemCardComponent'];
  };
}

// Individual virtualized item renderer
const VirtualizedItem = memo<VirtualizedItemProps>(({ index, style, data }) => {
  const { items, itemName, onEnabledChange, onTaxChange, onRemove, isCustom, ItemCardComponent } = data;
  const item = items[index];

  if (!item) return null;

  return (
    <div style={style} className="px-1">
      <div className="pb-4">
        <ItemCardComponent
          item={item}
          index={index}
          itemName={itemName}
          onEnabledChange={onEnabledChange}
          onTaxChange={onTaxChange}
          onRemove={onRemove}
          isCustom={isCustom}
        />
      </div>
    </div>
  );
});

VirtualizedItem.displayName = 'VirtualizedItem';

// Main virtualized list component
export const VirtualizedItemList = memo<VirtualizedItemListProps>(({
  items,
  itemName,
  onEnabledChange,
  onTaxChange,
  onRemove,
  isCustom,
  ItemCardComponent
}) => {
  // Calculate optimal height based on number of items
  const listHeight = useMemo(() => {
    const itemHeight = 120; // Approximate height of each item card
    const maxHeight = 600; // Maximum height before scrolling
    const calculatedHeight = Math.min(items.length * itemHeight, maxHeight);
    return Math.max(calculatedHeight, 240); // Minimum height
  }, [items.length]);

  // Memoize the data object to prevent unnecessary re-renders
  const listData = useMemo(() => ({
    items,
    itemName,
    onEnabledChange,
    onTaxChange,
    onRemove,
    isCustom,
    ItemCardComponent
  }), [items, itemName, onEnabledChange, onTaxChange, onRemove, isCustom, ItemCardComponent]);

  // For small lists, render normally without virtualization
  if (items.length <= 10) {
    return (
      <div className="grid gap-4">
        {items.map((item, index) => (
          <ItemCardComponent
            key={item.id}
            item={item}
            index={index}
            itemName={itemName}
            onEnabledChange={onEnabledChange}
            onTaxChange={onTaxChange}
            onRemove={onRemove}
            isCustom={isCustom}
          />
        ))}
      </div>
    );
  }

  // For large lists, use virtualization
  return (
    <div className="border rounded-lg overflow-hidden">
      <List
        height={listHeight}
        itemCount={items.length}
        itemSize={120}
        itemData={listData}
        overscanCount={5} // Render 5 extra items outside visible area for smooth scrolling
        className="scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
      >
        {VirtualizedItem}
      </List>
      
      {/* Footer with total count for large lists */}
      <div className="bg-gray-50 px-4 py-2 border-t text-sm text-gray-600 text-center">
        Showing {items.length} {items.length === 1 ? itemName : `${itemName}s`}
        {items.length > 50 && (
          <span className="ml-2 text-teal-600 font-medium">
            (Using virtual scrolling for performance)
          </span>
        )}
      </div>
    </div>
  );
});

VirtualizedItemList.displayName = 'VirtualizedItemList';

// Hook to determine if virtualization should be used
export const useVirtualization = (itemCount: number, threshold: number = 10) => {
  return useMemo(() => ({
    shouldVirtualize: itemCount > threshold,
    itemCount,
    threshold
  }), [itemCount, threshold]);
};