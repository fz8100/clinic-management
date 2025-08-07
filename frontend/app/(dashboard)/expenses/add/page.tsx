"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import {
  useCreateExpenseMutation,
  useGetExpenseCategoriesQuery,
  useGetTaxRatesQuery,
  type CreateExpenseRequest,
} from "@/store/api/expensesApi";
import { useGetInventoryQuery, type InventoryProduct } from "@/store/api/inventoryApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  Receipt,
  ArrowLeft,
  Package,
  Search,
  DollarSign,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { useToast } from "@/hooks/useToast";

interface SelectedProduct extends InventoryProduct {
  selectedQuantity: number;
  selectedUnitCost: number;
}

export default function AddExpensePage() {
  const router = useRouter();
  const { toast } = useToast();
  const clinicId = useAppSelector(selectUserClinic);

  // Form state
  const [formData, setFormData] = useState<CreateExpenseRequest>({
    date: new Date().toISOString().split('T')[0],
    vendor: '',
    category: '',
    totalAmount: 0,
    taxPercentage: 0,
    notes: '',
    expenseType: 'general',
    productId: undefined,
    unitCost: undefined,
    quantity: undefined,
  });

  // Product search state
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<SelectedProduct | null>(null);

  // API hooks
  const [createExpense, { isLoading: isCreating }] = useCreateExpenseMutation();
  const { data: categoriesData } = useGetExpenseCategoriesQuery();
  const { data: taxRatesData } = useGetTaxRatesQuery();
  const { data: inventoryData, isLoading: isLoadingProducts } = useGetInventoryQuery(
    {
      clinicId: clinicId || "",
      search: productSearchQuery.trim() || undefined,
      limit: 50,
    },
    {
      skip: !clinicId || !showProductSearch,
    }
  );

  const categories = categoriesData?.categories || [];
  const taxRates = taxRatesData?.taxRates || [];
  const products = inventoryData?.inventory || [];

  // Handle form field changes
  const handleInputChange = (field: keyof CreateExpenseRequest, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle expense type change
  const handleExpenseTypeChange = (type: 'general' | 'product') => {
    setFormData(prev => ({
      ...prev,
      expenseType: type,
      productId: undefined,
      unitCost: undefined,
      quantity: undefined,
    }));
    setSelectedProduct(null);
  };

  // Handle product selection
  const handleProductSelect = (product: InventoryProduct) => {
    const selectedProd: SelectedProduct = {
      ...product,
      selectedQuantity: 1,
      selectedUnitCost: product.unitPrice,
    };
    setSelectedProduct(selectedProd);
    setFormData(prev => ({
      ...prev,
      productId: product.productId,
      unitCost: product.unitPrice,
      quantity: 1,
    }));
    setShowProductSearch(false);
  };

  // Handle product quantity/unit cost changes
  const handleProductChange = (field: 'selectedQuantity' | 'selectedUnitCost', value: number) => {
    if (!selectedProduct) return;
    
    const updatedProduct = { ...selectedProduct, [field]: value };
    setSelectedProduct(updatedProduct);
    
    if (field === 'selectedQuantity') {
      setFormData(prev => ({ ...prev, quantity: value }));
    } else {
      setFormData(prev => ({ ...prev, unitCost: value }));
    }
  };

  // Calculate total based on product details
  useEffect(() => {
    if (formData.expenseType === 'product' && selectedProduct) {
      const subtotal = selectedProduct.selectedUnitCost * selectedProduct.selectedQuantity;
      const tax = (subtotal * (formData.taxPercentage || 0)) / 100;
      const total = subtotal + tax;
      setFormData(prev => ({ ...prev, totalAmount: total }));
    }
  }, [selectedProduct, formData.taxPercentage, formData.expenseType]);

  // Form validation
  const isFormValid = () => {
    if (!formData.date || !formData.vendor || !formData.category || formData.totalAmount <= 0) {
      return false;
    }
    
    if (formData.expenseType === 'product') {
      return !!(formData.productId && formData.unitCost && formData.quantity);
    }
    
    return true;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isFormValid()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      await createExpense(formData).unwrap();
      toast.success("Expense created successfully!");
      router.push("/clinic-admin/expenses");
    } catch (error: any) {
      console.error('Create expense error:', error);
      toast.error(error?.data?.message || "Failed to create expense. Please try again.");
    }
  };

  // Helper functions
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
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="flex items-center"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Add New Expense</h1>
          <p className="text-muted-foreground">
            Record a new expense for the clinic
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Receipt className="h-5 w-5 mr-2" />
              Basic Information
            </CardTitle>
            <CardDescription>
              Enter the basic details of the expense
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Expense Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => handleInputChange('date', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vendor">Vendor *</Label>
                <Input
                  id="vendor"
                  placeholder="Enter vendor name"
                  value={formData.vendor}
                  onChange={(e) => handleInputChange('vendor', e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select value={formData.category} onValueChange={(value) => handleInputChange('category', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="expenseType">Expense Type *</Label>
                <Select value={formData.expenseType} onValueChange={handleExpenseTypeChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select expense type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General Expense</SelectItem>
                    <SelectItem value="product">Product Purchase</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Additional notes about this expense..."
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Product Selection (if product expense) */}
        {formData.expenseType === 'product' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="h-5 w-5 mr-2" />
                Product Information
              </CardTitle>
              <CardDescription>
                Select a product and specify purchase details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!selectedProduct ? (
                <div className="text-center py-8">
                  <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-sm font-medium text-foreground mb-2">
                    No Product Selected
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Search and select a product from your inventory
                  </p>
                  <Button type="button" onClick={() => setShowProductSearch(true)}>
                    <Search className="h-4 w-4 mr-2" />
                    Search Products
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{selectedProduct.productName}</h4>
                      <p className="text-sm text-muted-foreground">{selectedProduct.description}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        <Badge className={getCategoryColor(selectedProduct.category)}>
                          {selectedProduct.category.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {selectedProduct.quantity} in stock
                        </span>
                      </div>
                    </div>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowProductSearch(true)}
                    >
                      Change
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="unitCost">Unit Cost *</Label>
                      <Input
                        id="unitCost"
                        type="number"
                        step="0.01"
                        min="0"
                        value={selectedProduct.selectedUnitCost}
                        onChange={(e) => handleProductChange('selectedUnitCost', parseFloat(e.target.value) || 0)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity *</Label>
                      <Input
                        id="quantity"
                        type="number"
                        min="1"
                        value={selectedProduct.selectedQuantity}
                        onChange={(e) => handleProductChange('selectedQuantity', parseInt(e.target.value) || 1)}
                        required
                      />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Amount & Tax */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <DollarSign className="h-5 w-5 mr-2" />
              Amount & Tax
            </CardTitle>
            <CardDescription>
              Specify the expense amount and tax details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="taxPercentage">Tax Rate</Label>
                <Select 
                  value={(formData.taxPercentage || 0).toString()} 
                  onValueChange={(value) => handleInputChange('taxPercentage', parseFloat(value))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select tax rate" />
                  </SelectTrigger>
                  <SelectContent>
                    {taxRates.map((rate) => (
                      <SelectItem key={rate.value} value={rate.value.toString()}>
                        {rate.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="totalAmount">
                  Total Amount (Including Tax) *
                  {formData.expenseType === 'product' && selectedProduct && (
                    <span className="text-xs text-muted-foreground block">
                      Calculated automatically: {formatCurrency(selectedProduct.selectedUnitCost * selectedProduct.selectedQuantity)} + {formData.taxPercentage}% tax
                    </span>
                  )}
                </Label>
                <Input
                  id="totalAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.totalAmount}
                  onChange={(e) => handleInputChange('totalAmount', parseFloat(e.target.value) || 0)}
                  required
                  disabled={formData.expenseType === 'product' && !!selectedProduct}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={!isFormValid() || isCreating}>
            {isCreating ? "Creating..." : "Create Expense"}
          </Button>
        </div>
      </form>

      {/* Product Search Dialog */}
      <Dialog open={showProductSearch} onOpenChange={setShowProductSearch}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Package className="h-5 w-5 mr-2" />
              Select Product
            </DialogTitle>
            <DialogDescription>
              Search and select a product from your inventory to add to this expense.
            </DialogDescription>
          </DialogHeader>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products by name, category, or supplier..."
              value={productSearchQuery}
              onChange={(e) => setProductSearchQuery(e.target.value)}
              className="pl-10"
              autoFocus
            />
          </div>

          {/* Products List */}
          <div className="flex-1 overflow-y-auto">
            {isLoadingProducts ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span className="ml-2 text-sm text-muted-foreground">Searching products...</span>
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Package className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-sm font-medium text-foreground mb-2">
                  {productSearchQuery ? "No products found" : "No products available"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {productSearchQuery 
                    ? `Try adjusting your search term "${productSearchQuery}"`
                    : "Add products to your inventory to see them here"
                  }
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {products.map((product) => {
                  const stockInfo = getStockStatus(product);
                  const StockIcon = stockInfo.icon;
                  
                  return (
                    <div
                      key={product.productId}
                      className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                      onClick={() => handleProductSelect(product)}
                    >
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
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowProductSearch(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}