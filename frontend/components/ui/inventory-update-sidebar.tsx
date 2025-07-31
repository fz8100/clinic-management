"use client";

import React, { useState, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useGetInventoryQuery, useUpdateInventoryItemMutation, type InventoryProduct } from "@/store/api/inventoryApi";
import { useCreateExpenseMutation, useGetExpenseCategoriesQuery, useGetTaxRatesQuery } from "@/store/api/expensesApi";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import { useToast } from "@/hooks/useToast";
import {
  Package,
  ShoppingCart,
  DollarSign,
  Calendar,
  FileText,
  AlertCircle,
  Check,
  Search,
  Plus,
  Minus,
} from "lucide-react";

interface InventoryUpdateSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SelectedProduct {
  product: InventoryProduct;
  newQuantity: number;
  quantityChange: number;
}

interface ExpenseData {
  vendor: string;
  category: string;
  totalAmount: number;
  taxPercentage: number;
  notes: string;
  date: string;
}

export default function InventoryUpdateSidebar({ isOpen, onClose }: InventoryUpdateSidebarProps) {
  const clinicId = useAppSelector(selectUserClinic);
  const { toast } = useToast();

  // States
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [addExpense, setAddExpense] = useState(false);
  const [expenseData, setExpenseData] = useState<ExpenseData>({
    vendor: "",
    category: "",
    totalAmount: 0,
    taxPercentage: 0,
    notes: "",
    date: new Date().toISOString().split('T')[0],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // API hooks
  const { data: inventoryData, isLoading: isLoadingInventory } = useGetInventoryQuery(
    { clinicId: clinicId || "" },
    { skip: !clinicId }
  );
  const { data: expenseCategories } = useGetExpenseCategoriesQuery();
  const { data: taxRates } = useGetTaxRatesQuery();
  const [updateInventoryItem] = useUpdateInventoryItemMutation();
  const [createExpense] = useCreateExpenseMutation();

  // Filter products based on search
  const filteredProducts = inventoryData?.inventory?.filter(product =>
    product.status === 'active' &&
    (product.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
     product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
     product.supplier.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];

  // Reset form when sidebar closes
  useEffect(() => {
    if (!isOpen) {
      setSearchTerm("");
      setSelectedProducts([]);
      setAddExpense(false);
      setExpenseData({
        vendor: "",
        category: "",
        totalAmount: 0,
        taxPercentage: 0,
        notes: "",
        date: new Date().toISOString().split('T')[0],
      });
    }
  }, [isOpen]);

  // Calculate total expense amount based on selected products
  useEffect(() => {
    if (addExpense && selectedProducts.length > 0) {
      const total = selectedProducts.reduce((sum, selected) => {
        const increaseQty = Math.max(0, selected.quantityChange);
        return sum + (selected.product.unitPrice * increaseQty);
      }, 0);
      setExpenseData(prev => ({ ...prev, totalAmount: total }));
    }
  }, [selectedProducts, addExpense]);

  const handleProductSelect = (product: InventoryProduct) => {
    const existingIndex = selectedProducts.findIndex(p => p.product.productId === product.productId);
    
    if (existingIndex >= 0) {
      // Remove if already selected
      setSelectedProducts(prev => prev.filter((_, index) => index !== existingIndex));
    } else {
      // Add new product
      setSelectedProducts(prev => [...prev, {
        product,
        newQuantity: product.quantity,
        quantityChange: 0,
      }]);
    }
  };

  const handleQuantityChange = (productId: string, newQuantity: number) => {
    setSelectedProducts(prev =>
      prev.map(selected =>
        selected.product.productId === productId
          ? {
              ...selected,
              newQuantity: Math.max(0, newQuantity),
              quantityChange: Math.max(0, newQuantity) - selected.product.quantity,
            }
          : selected
      )
    );
  };

  const handleSubmit = async () => {
    if (selectedProducts.length === 0) {
      toast("No Products Selected", {
        description: "Please select at least one product to update.",
      });
      return;
    }

    // Validate expense data if adding expense
    if (addExpense) {
      if (!expenseData.vendor.trim()) {
        toast("Vendor Required", {
          description: "Please enter a vendor name for the expense.",
        });
        return;
      }
      if (!expenseData.category) {
        toast("Category Required", {
          description: "Please select an expense category.",
        });
        return;
      }
    }

    setIsSubmitting(true);

    try {
      // Update inventory quantities
      const inventoryPromises = selectedProducts.map(selected =>
        updateInventoryItem({
          productId: selected.product.productId,
          data: { quantity: selected.newQuantity },
          clinicId,
        }).unwrap()
      );

      await Promise.all(inventoryPromises);

      // Create expense if requested
      if (addExpense && expenseData.totalAmount > 0) {
        await createExpense({
          ...expenseData,
          expenseType: 'product',
        }).unwrap();
      }

      toast("Inventory Updated Successfully", {
        description: `Updated ${selectedProducts.length} product(s)${addExpense ? " and created expense record" : ""}.`,
      });

      onClose();
    } catch (error: any) {
      console.error("Error updating inventory:", error);
      toast("Update Failed", {
        description: error.data?.message || "Failed to update inventory. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTotalValue = () => {
    return selectedProducts.reduce((sum, selected) => 
      sum + (selected.newQuantity * selected.product.unitPrice), 0
    );
  };

  const getTotalQuantityChange = () => {
    return selectedProducts.reduce((sum, selected) => sum + selected.quantityChange, 0);
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-full max-w-2xl p-0" side="right">
        <div className="flex flex-col h-full">
          <SheetHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <Package className="h-6 w-6 text-blue-600" />
              Update Inventory
            </SheetTitle>
            <SheetDescription>
              Select products to update stock quantities and optionally add expense records
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-6">
              {/* Search Products */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Search Products</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, category, or supplier..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Product Selection */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Available Products</Label>
                {isLoadingInventory ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-sm text-muted-foreground">Loading products...</div>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    {searchTerm ? "No products found matching your search" : "No products available"}
                  </div>
                ) : (
                  <div className="grid gap-2 max-h-64 overflow-y-auto">
                    {filteredProducts.map((product) => (
                      <Card
                        key={product.productId}
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          selectedProducts.some(p => p.product.productId === product.productId)
                            ? "ring-2 ring-blue-500 bg-blue-50"
                            : "hover:bg-gray-50"
                        }`}
                        onClick={() => handleProductSelect(product)}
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

              {/* Selected Products - Quantity Updates */}
              {selectedProducts.length > 0 && (
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Update Quantities</Label>
                  <div className="space-y-3">
                    {selectedProducts.map((selected) => (
                      <Card key={selected.product.productId} className="bg-gray-50">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-sm">{selected.product.productName}</h4>
                              <div className="text-xs text-muted-foreground mt-1">
                                Current: {selected.product.quantity} • Price: ${selected.product.unitPrice.toFixed(2)}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleQuantityChange(
                                  selected.product.productId,
                                  selected.newQuantity - 1
                                )}
                                disabled={selected.newQuantity <= 0}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <Input
                                type="number"
                                min="0"
                                value={selected.newQuantity}
                                onChange={(e) => handleQuantityChange(
                                  selected.product.productId,
                                  parseInt(e.target.value) || 0
                                )}
                                className="w-20 text-center"
                              />
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleQuantityChange(
                                  selected.product.productId,
                                  selected.newQuantity + 1
                                )}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                          {selected.quantityChange !== 0 && (
                            <div className="mt-2 text-xs">
                              <span className={`font-medium ${
                                selected.quantityChange > 0 ? "text-green-600" : "text-red-600"
                              }`}>
                                {selected.quantityChange > 0 ? "+" : ""}{selected.quantityChange} units
                                {selected.quantityChange > 0 && (
                                  <span className="text-muted-foreground ml-1">
                                    (${(selected.quantityChange * selected.product.unitPrice).toFixed(2)})
                                  </span>
                                )}
                              </span>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Summary */}
              {selectedProducts.length > 0 && (
                <Card className="bg-blue-50 border-blue-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <ShoppingCart className="h-4 w-4" />
                      Update Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Products:</span>
                        <div className="font-medium">{selectedProducts.length}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Total Value:</span>
                        <div className="font-medium">${getTotalValue().toFixed(2)}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Quantity Change:</span>
                        <div className={`font-medium ${
                          getTotalQuantityChange() > 0 ? "text-green-600" : 
                          getTotalQuantityChange() < 0 ? "text-red-600" : ""
                        }`}>
                          {getTotalQuantityChange() > 0 ? "+" : ""}{getTotalQuantityChange()}
                        </div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Expense Cost:</span>
                        <div className="font-medium text-orange-600">
                          ${selectedProducts.reduce((sum, selected) => 
                            sum + (Math.max(0, selected.quantityChange) * selected.product.unitPrice), 0
                          ).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Add Expense Option */}
              {selectedProducts.some(p => p.quantityChange > 0) && (
                <div className="space-y-4">
                  <Separator />
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="add-expense"
                      checked={addExpense}
                      onCheckedChange={(checked) => setAddExpense(checked === true)}
                    />
                    <Label htmlFor="add-expense" className="text-sm font-medium cursor-pointer">
                      Add expense record for inventory increase
                    </Label>
                  </div>

                  {addExpense && (
                    <Card className="bg-orange-50 border-orange-200">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <DollarSign className="h-4 w-4" />
                          Expense Details
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="vendor" className="text-xs">Vendor *</Label>
                            <Input
                              id="vendor"
                              value={expenseData.vendor}
                              onChange={(e) => setExpenseData(prev => ({ ...prev, vendor: e.target.value }))}
                              placeholder="Supplier name"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="expense-date" className="text-xs">Date *</Label>
                            <Input
                              id="expense-date"
                              type="date"
                              value={expenseData.date}
                              onChange={(e) => setExpenseData(prev => ({ ...prev, date: e.target.value }))}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="expense-category" className="text-xs">Category *</Label>
                            <Select
                              value={expenseData.category}
                              onValueChange={(value) => setExpenseData(prev => ({ ...prev, category: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                              <SelectContent>
                                {expenseCategories?.categories?.map((category) => (
                                  <SelectItem key={category.value} value={category.value}>
                                    {category.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="tax-rate" className="text-xs">Tax Rate</Label>
                            <Select
                              value={expenseData.taxPercentage.toString()}
                              onValueChange={(value) => setExpenseData(prev => ({ ...prev, taxPercentage: parseFloat(value) }))}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select tax rate" />
                              </SelectTrigger>
                              <SelectContent>
                                {taxRates?.taxRates?.map((rate) => (
                                  <SelectItem key={rate.value} value={rate.value.toString()}>
                                    {rate.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="total-amount" className="text-xs">Total Amount</Label>
                          <Input
                            id="total-amount"
                            type="number"
                            step="0.01"
                            min="0"
                            value={expenseData.totalAmount}
                            onChange={(e) => setExpenseData(prev => ({ ...prev, totalAmount: parseFloat(e.target.value) || 0 }))}
                            className="bg-white"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="notes" className="text-xs">Notes</Label>
                          <Textarea
                            id="notes"
                            value={expenseData.notes}
                            onChange={(e) => setExpenseData(prev => ({ ...prev, notes: e.target.value }))}
                            placeholder="Additional notes about this expense..."
                            rows={2}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Validation Alerts */}
              {addExpense && (!expenseData.vendor.trim() || !expenseData.category) && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Please fill in the vendor name and category for the expense record.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </ScrollArea>

          {/* Actions */}
          <div className="px-6 py-4 border-t bg-gray-50">
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={selectedProducts.length === 0 || isSubmitting}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Update Inventory
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}