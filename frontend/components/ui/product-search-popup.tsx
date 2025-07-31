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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGetInventoryQuery, type InventoryProduct } from "@/store/api/inventoryApi";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import { Search, Package, DollarSign, AlertTriangle, CheckCircle, ShoppingCart, Plus } from "lucide-react";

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
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-emerald-50 to-blue-50">
          <DialogTitle className="flex items-center gap-3 text-xl">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <Package className="h-6 w-6 text-emerald-600" />
            </div>
            Add Products to Invoice
          </DialogTitle>
          <DialogDescription className="text-base mt-2">
            Search and select products from your inventory to add to the invoice.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 px-6 py-4">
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

            {/* Selected Products Summary */}
            {selectedProducts.size > 0 && (
              <Card className="bg-emerald-50 border-emerald-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4 text-emerald-600" />
                    Selected Products ({selectedProducts.size})
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex flex-wrap gap-2">
                    {Array.from(selectedProducts.values()).map((product) => (
                      <Badge key={product.productId} variant="secondary" className="text-xs bg-emerald-100 text-emerald-800 border-emerald-300">
                        {product.productName} × {product.selectedQuantity}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Products List */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Available Products</Label>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="flex items-center gap-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600"></div>
                    <span className="text-sm text-muted-foreground">Searching products...</span>
                  </div>
                </div>
              ) : products.length === 0 ? (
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
              ) : (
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
                                handleProductToggle(product, checked === true)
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
                                        handleQuantityChange(product.productId, parseInt(e.target.value) || 1)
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
              )}
            </div>
          </div>
        </ScrollArea>

        <div className="px-6 py-4 border-t bg-gray-50">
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
      </DialogContent>
    </Dialog>
  );
}