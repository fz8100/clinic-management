"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Check } from "lucide-react";
import type { InventoryProduct } from "@/store/api/inventoryApi";
import type { SelectedProduct } from "./types";

interface ProductSearchProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  products: InventoryProduct[];
  selectedProducts: SelectedProduct[];
  onProductSelect: (product: InventoryProduct) => void;
  isLoading: boolean;
}

export const ProductSearch: React.FC<ProductSearchProps> = ({
  searchTerm,
  onSearchChange,
  products,
  selectedProducts,
  onProductSelect,
  isLoading,
}) => {
  return (
    <>
      {/* Search Products */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Search Products</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, category, or supplier..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Product Selection */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Available Products</Label>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-sm text-muted-foreground">Loading products...</div>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-8 text-sm text-muted-foreground">
            {searchTerm ? "No products found matching your search" : "No products available"}
          </div>
        ) : (
          <div className="grid gap-2 max-h-64 overflow-y-auto">
            {products.map((product) => (
              <Card
                key={product.productId}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  selectedProducts.some(p => p.product.productId === product.productId)
                    ? "ring-2 ring-blue-500 bg-blue-50"
                    : "hover:bg-gray-50"
                }`}
                onClick={() => onProductSelect(product)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-sm">{product.productName}</h4>
                        <Badge variant="outline" className="text-xs">
                          {product.category.replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                        <span>Stock: {product.quantity}</span>
                        <span>Price: ${product.unitPrice.toFixed(2)}</span>
                        {product.quantity <= product.minimumStock && (
                          <Badge variant="destructive" className="text-xs">Low Stock</Badge>
                        )}
                      </div>
                    </div>
                    {selectedProducts.some(p => p.product.productId === product.productId) && (
                      <Check className="h-5 w-5 text-blue-600" />
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
};