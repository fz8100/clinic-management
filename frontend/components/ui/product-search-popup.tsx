"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useGetInventoryQuery, type InventoryProduct } from "@/store/api/inventoryApi";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import { Search, Package, DollarSign, AlertTriangle, CheckCircle } from "lucide-react";

interface SelectedProduct extends InventoryProduct {
  selectedQuantity: number;
}

interface ProductSearchPopupProps {
  open: boolean;
  onClose: () => void;
  onAddProducts: (products: SelectedProduct[]) => void;
}

export default function ProductSearchPopup({
  open,
  onClose,
  onAddProducts,
}: ProductSearchPopupProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<Map<string, SelectedProduct>>(new Map());
  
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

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

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Package className="h-5 w-5 mr-2" />
            Add Products to Invoice
          </DialogTitle>
          <DialogDescription>
            Search and select products from your inventory to add to the invoice.
          </DialogDescription>
        </DialogHeader>

        {/* Search Input */}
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

        {/* Selected Products Summary */}
        {selectedProducts.size > 0 && (
          <div className="bg-muted/50 p-3 rounded-lg">
            <h4 className="text-sm font-medium mb-2">
              Selected Products ({selectedProducts.size})
            </h4>
            <div className="flex flex-wrap gap-2">
              {Array.from(selectedProducts.values()).map((product) => (
                <Badge key={product.productId} variant="secondary" className="text-xs">
                  {product.productName} × {product.selectedQuantity}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Products List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="ml-2 text-sm text-muted-foreground">Searching products...</span>
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-sm font-medium text-foreground mb-2">
                {searchQuery ? "No products found" : "No products available"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {searchQuery 
                  ? `Try adjusting your search term "${searchQuery}"`
                  : "Add products to your inventory to see them here"
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {products.map((product) => {
                const isSelected = selectedProducts.has(product.productId);
                const selectedQuantity = selectedProducts.get(product.productId)?.selectedQuantity || 1;
                const stockInfo = getStockStatus(product);
                const StockIcon = stockInfo.icon;
                
                return (
                  <div
                    key={product.productId}
                    className={`flex items-center space-x-3 p-4 border rounded-lg transition-colors ${
                      isSelected ? "bg-primary/5 border-primary/20" : "hover:bg-muted/50"
                    } ${product.quantity === 0 ? "opacity-60" : ""}`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) => 
                        handleProductToggle(product, checked === true)
                      }
                      disabled={product.quantity === 0}
                    />
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium truncate pr-2">
                          {product.productName}
                        </h4>
                        <div className="flex items-center space-x-2">
                          <Badge className={getCategoryColor(product.category)} variant="secondary">
                            {product.category.replace('_', ' ')}
                          </Badge>
                          <div className={`flex items-center text-xs ${stockInfo.color}`}>
                            <StockIcon className="h-3 w-3 mr-1" />
                            {product.quantity} in stock
                          </div>
                        </div>
                      </div>
                      
                      {product.description && (
                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                          {product.description}
                        </p>
                      )}
                      
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Supplier: {product.supplier || "Not specified"}</span>
                        <div className="flex items-center">
                          <DollarSign className="h-3 w-3 mr-1" />
                          <span className="font-medium">{formatCurrency(product.unitPrice)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quantity Selector */}
                    {isSelected && (
                      <div className="flex items-center space-x-2">
                        <Label htmlFor={`qty-${product.productId}`} className="text-xs whitespace-nowrap">
                          Qty:
                        </Label>
                        <Input
                          id={`qty-${product.productId}`}
                          type="number"
                          min="1"
                          max={product.quantity}
                          value={selectedQuantity}
                          onChange={(e) => 
                            handleQuantityChange(product.productId, parseInt(e.target.value) || 1)
                          }
                          className="w-16 h-8 text-xs"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleAddProducts} 
            disabled={selectedProducts.size === 0}
            className="min-w-24"
          >
            Add {selectedProducts.size > 0 ? `(${selectedProducts.size})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}