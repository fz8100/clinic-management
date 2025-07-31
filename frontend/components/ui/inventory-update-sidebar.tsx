"use client";

import React, { useState, useEffect, lazy, Suspense } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGetInventoryQuery, useUpdateInventoryItemMutation } from "@/store/api/inventoryApi";
import { useCreateExpenseMutation, useGetExpenseCategoriesQuery, useGetTaxRatesQuery } from "@/store/api/expensesApi";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import { useToast } from "@/hooks/useToast";
import { Package, Check } from "lucide-react";
import type { InventoryUpdateSidebarProps, SelectedProduct, ExpenseData } from "./inventory-sidebar/types";

// Lazy load components for better performance
const ProductSearch = lazy(() => import("./inventory-sidebar/ProductSearch").then(m => ({ default: m.ProductSearch })));
const QuantityUpdater = lazy(() => import("./inventory-sidebar/QuantityUpdater").then(m => ({ default: m.QuantityUpdater })));
const UpdateSummary = lazy(() => import("./inventory-sidebar/UpdateSummary").then(m => ({ default: m.UpdateSummary })));
const ExpenseForm = lazy(() => import("./inventory-sidebar/ExpenseForm").then(m => ({ default: m.ExpenseForm })));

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
              <Suspense fallback={<div className="animate-pulse h-20 bg-gray-100 rounded" />}>
                <ProductSearch
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  products={filteredProducts}
                  selectedProducts={selectedProducts}
                  onProductSelect={handleProductSelect}
                  isLoading={isLoadingInventory}
                />
              </Suspense>

              <Suspense fallback={<div className="animate-pulse h-16 bg-gray-100 rounded" />}>
                <QuantityUpdater
                  selectedProducts={selectedProducts}
                  onQuantityChange={handleQuantityChange}
                />
              </Suspense>

              <Suspense fallback={<div className="animate-pulse h-32 bg-gray-100 rounded" />}>
                <UpdateSummary selectedProducts={selectedProducts} />
              </Suspense>

              <Suspense fallback={<div className="animate-pulse h-40 bg-gray-100 rounded" />}>
                <ExpenseForm
                  selectedProducts={selectedProducts}
                  addExpense={addExpense}
                  onAddExpenseChange={(checked) => setAddExpense(checked)}
                  expenseData={expenseData}
                  onExpenseDataChange={(data) => setExpenseData(prev => ({ ...prev, ...data }))}
                  expenseCategories={expenseCategories}
                  taxRates={taxRates}
                />
              </Suspense>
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