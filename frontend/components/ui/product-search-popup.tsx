"use client";

import React, { useState, useEffect, lazy, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UnifiedSidebar } from "@/components/ui/sidebars/UnifiedSidebar";
import { useGetInventoryQuery } from "@/store/api/inventoryApi";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import { Search, Package, Plus } from "lucide-react";
import type { ProductSearchPopupProps, SelectedProductWithQuantity } from "./product-search/types";

// Lazy load components
const ProductGrid = lazy(() => import("./product-search/ProductGrid").then(m => ({ default: m.ProductGrid })));
const SelectedProductsSummary = lazy(() => import("./product-search/SelectedProductsSummary").then(m => ({ default: m.SelectedProductsSummary })));

export default function ProductSearchPopup({
  open,
  onClose,
  onAddProducts,
}: ProductSearchPopupProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<Map<string, SelectedProductWithQuantity>>(new Map());
  
  const clinicId = useAppSelector(selectUserClinic);
  
  const { data: inventoryData, isLoading } = useGetInventoryQuery(
    {
      clinicId: clinicId || "",
      search: searchQuery.trim() || undefined,
      limit: 50,
    },
    {
      skip: !clinicId || !open,
    }
  );

  // Reset state when popup opens/closes
  useEffect(() => {
    if (!open) {
      setSearchQuery("");
      setSelectedProducts(new Map());
    }
  }, [open]);

  const products = inventoryData?.inventory || [];

  const handleProductToggle = (product: InventoryProduct, checked: boolean) => {
    const newSelected = new Map(selectedProducts);
    
    if (checked) {
      newSelected.set(product.productId, {
        ...product,
        selectedQuantity: 1, // Default to 1
      });
    } else {
      newSelected.delete(product.productId);
    }
    
    setSelectedProducts(newSelected);
  };

  const handleQuantityChange = (productId: string, quantity: number) => {
    const newSelected = new Map(selectedProducts);
    const product = newSelected.get(productId);
    
    if (product && quantity > 0 && quantity <= product.quantity) {
      newSelected.set(productId, {
        ...product,
        selectedQuantity: quantity,
      });
      setSelectedProducts(newSelected);
    }
  };

  const handleAddProducts = () => {
    const productsToAdd = Array.from(selectedProducts.values());
    if (productsToAdd.length > 0) {
      onAddProducts(productsToAdd);
      onClose();
    }
  };


  return (
    <UnifiedSidebar
      isOpen={open}
      onClose={onClose}
      title="Add Products to Invoice"
      description="Search and select products from your inventory to add to the invoice."
      size="2xl"
      type="dialog"
      className="max-w-4xl"
    >
      <div className="px-6 py-4">
        <div className="space-y-6">
          {/* Search Input */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Search Products</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products by name, category, or supplier..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                autoFocus
              />
            </div>
          </div>

          <Suspense fallback={<div className="animate-pulse h-20 bg-gray-100 rounded" />}>
            <SelectedProductsSummary selectedProducts={selectedProducts} />
          </Suspense>

          {/* Products List */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Available Products</Label>
            <Suspense fallback={<div className="animate-pulse h-96 bg-gray-100 rounded" />}>
              <ProductGrid
                products={products}
                selectedProducts={selectedProducts}
                onProductToggle={handleProductToggle}
                onQuantityChange={handleQuantityChange}
                isLoading={isLoading}
                searchQuery={searchQuery}
              />
            </Suspense>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 border-t bg-gray-50 mt-auto">
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button 
            onClick={handleAddProducts} 
            disabled={selectedProducts.size === 0}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Products {selectedProducts.size > 0 ? `(${selectedProducts.size})` : ""}
          </Button>
        </div>
      </div>
    </UnifiedSidebar>
  );
}