"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Package, DollarSign, AlertTriangle, CheckCircle } from "lucide-react";
import type { InventoryProduct } from "@/store/api/inventoryApi";
import type { SelectedProductWithQuantity } from "./types";

interface ProductGridProps {
  products: InventoryProduct[];
  selectedProducts: Map<string, SelectedProductWithQuantity>;
  onProductToggle: (product: InventoryProduct, checked: boolean) => void;
  onQuantityChange: (productId: string, quantity: number) => void;
  isLoading: boolean;
  searchQuery: string;
}

export const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  selectedProducts,
  onProductToggle,
  onQuantityChange,
  isLoading,
  searchQuery,
}) => {
  const getCategoryColor = (category: string) => {
    const colors = {
      medical_devices: "bg-blue-100 text-blue-800",
      medications: "bg-green-100 text-green-800",
      supplies: "bg-yellow-100 text-yellow-800",
      equipment: "bg-purple-100 text-purple-800",
      consumables: "bg-orange-100 text-orange-800",
      other: "bg-gray-100 text-gray-800",
    };
    return colors[category as keyof typeof colors] || colors.other;
  };

  const getStockStatus = (product: InventoryProduct) => {
    if (product.quantity === 0) {
      return { status: "out-of-stock", color: "text-red-600", icon: AlertTriangle };
    } else if (product.quantity <= product.minimumStock) {
      return { status: "low-stock", color: "text-yellow-600", icon: AlertTriangle };
    }
    return { status: "in-stock", color: "text-green-600", icon: CheckCircle };
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-3">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600"></div>
          <span className="text-sm text-muted-foreground">Searching products...</span>
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <Card className="py-12">
        <CardContent className="flex flex-col items-center justify-center text-center">
          <div className="p-3 bg-gray-100 rounded-full mb-4">
            <Package className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-sm font-medium text-foreground mb-2">
            {searchQuery ? "No products found" : "No products available"}
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            {searchQuery 
              ? `Try adjusting your search term "${searchQuery}"`
              : "Add products to your inventory to see them here"
            }
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3 max-h-96 overflow-y-auto">
      {products.map((product) => {
        const isSelected = selectedProducts.has(product.productId);
        const selectedQuantity = selectedProducts.get(product.productId)?.selectedQuantity || 1;
        const stockInfo = getStockStatus(product);
        const StockIcon = stockInfo.icon;
        
        return (
          <Card
            key={product.productId}
            className={`cursor-pointer transition-all hover:shadow-md ${
              isSelected 
                ? "ring-2 ring-emerald-500 bg-emerald-50 border-emerald-200" 
                : "hover:bg-gray-50"
            } ${product.quantity === 0 ? "opacity-60" : ""}`}
          >
            <CardContent className="p-4">
              <div className="flex items-start space-x-3">
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={(checked) => 
                    onProductToggle(product, checked === true)
                  }
                  disabled={product.quantity === 0}
                  className="mt-1"
                />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="text-sm font-semibold text-gray-900 mb-1">
                        {product.productName}
                      </h4>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={getCategoryColor(product.category)} variant="secondary">
                          {product.category.replace('_', ' ')}
                        </Badge>
                        <div className={`flex items-center text-xs font-medium ${stockInfo.color}`}>
                          <StockIcon className="h-3 w-3 mr-1" />
                          {product.quantity} in stock
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center text-sm font-semibold text-gray-900">
                        <DollarSign className="h-4 w-4 mr-1" />
                        {formatCurrency(product.unitPrice)}
                      </div>
                    </div>
                  </div>
                  
                  {product.description && (
                    <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                      {product.description}
                    </p>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      Supplier: {product.supplier || "Not specified"}
                    </span>
                    
                    {/* Quantity Selector */}
                    {isSelected && (
                      <div className="flex items-center gap-2">
                        <Label htmlFor={`qty-${product.productId}`} className="text-xs font-medium">
                          Qty:
                        </Label>
                        <Input
                          id={`qty-${product.productId}`}
                          type="number"
                          min="1"
                          max={product.quantity}
                          value={selectedQuantity}
                          onChange={(e) => 
                            onQuantityChange(product.productId, parseInt(e.target.value) || 1)
                          }
                          className="w-16 h-8 text-xs"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};