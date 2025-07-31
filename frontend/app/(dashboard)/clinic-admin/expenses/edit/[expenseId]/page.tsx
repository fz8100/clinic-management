"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserClinic } from "@/store/slices/authSlice";
import {
  useGetExpenseQuery,
  useUpdateExpenseMutation,
  useGetExpenseCategoriesQuery,
  useGetTaxRatesQuery,
  type UpdateExpenseRequest,
} from "@/store/api/expensesApi";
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
import { Badge } from "@/components/ui/badge";
import {
  Receipt,
  ArrowLeft,
  Package,
  DollarSign,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/useToast";

export default function EditExpensePage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const clinicId = useAppSelector(selectUserClinic);
  const expenseId = params?.expenseId as string;

  // Form state
  const [formData, setFormData] = useState<UpdateExpenseRequest>({
    date: '',
    vendor: '',
    category: '',
    totalAmount: 0,
    taxPercentage: 0,
    notes: '',
  });

  // API hooks
  const { data: expenseData, isLoading: isLoadingExpense, error } = useGetExpenseQuery(expenseId, {
    skip: !expenseId,
  });
  const [updateExpense, { isLoading: isUpdating }] = useUpdateExpenseMutation();
  const { data: categoriesData } = useGetExpenseCategoriesQuery();
  const { data: taxRatesData } = useGetTaxRatesQuery();

  const expense = expenseData?.expense;
  const categories = categoriesData?.categories || [];
  const taxRates = taxRatesData?.taxRates || [];

  // Initialize form data when expense is loaded
  useEffect(() => {
    if (expense) {
      setFormData({
        date: expense.date,
        vendor: expense.vendor,
        category: expense.category,
        totalAmount: expense.totalAmount,
        taxPercentage: expense.taxPercentage,
        notes: expense.notes,
      });
    }
  }, [expense]);

  // Handle form field changes
  const handleInputChange = (field: keyof UpdateExpenseRequest, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Form validation
  const isFormValid = () => {
    return !!(formData.date && formData.vendor && formData.category && formData.totalAmount && formData.totalAmount > 0);
  };

  // Check if form has changes
  const hasChanges = () => {
    if (!expense) return false;
    return (
      formData.date !== expense.date ||
      formData.vendor !== expense.vendor ||
      formData.category !== expense.category ||
      formData.totalAmount !== expense.totalAmount ||
      formData.taxPercentage !== expense.taxPercentage ||
      formData.notes !== expense.notes
    );
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isFormValid()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (!hasChanges()) {
      toast.info("No changes detected.");
      return;
    }

    try {
      await updateExpense({ expenseId, body: formData }).unwrap();
      toast.success("Expense updated successfully!");
      router.push("/clinic-admin/expenses");
    } catch (error: any) {
      console.error('Update expense error:', error);
      toast.error(error?.data?.message || "Failed to update expense. Please try again.");
    }
  };

  // Helper functions
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (isLoadingExpense) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">Loading expense...</p>
        </div>
      </div>
    );
  }

  if (error || !expense) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Receipt className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Expense Not Found
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The requested expense could not be found.
          </p>
          <Button className="mt-4" onClick={() => router.push("/clinic-admin/expenses")}>
            Back to Expenses
          </Button>
        </div>
      </div>
    );
  }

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
          <h1 className="text-3xl font-bold text-foreground">Edit Expense</h1>
          <p className="text-muted-foreground">
            Update expense details for {expense.vendor}
          </p>
        </div>
      </div>

      {/* Product Expense Warning */}
      {expense.expenseType === 'product' && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <h3 className="text-sm font-medium text-amber-800">Product Expense</h3>
                <p className="text-sm text-amber-700 mt-1">
                  This is a product expense that affected inventory. You can only edit basic details like date, vendor, category, amount, tax, and notes. 
                  Product-specific fields (product selection, unit cost, quantity) cannot be modified after creation.
                </p>
                {expense.productId && (
                  <div className="mt-2 flex items-center space-x-2">
                    <Package className="h-4 w-4 text-amber-600" />
                    <span className="text-sm text-amber-700">
                      Quantity: {expense.quantity} | Unit Cost: {expense.unitCost ? formatCurrency(expense.unitCost) : 'N/A'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Receipt className="h-5 w-5 mr-2" />
              Basic Information
            </CardTitle>
            <CardDescription>
              Update the basic details of the expense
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
                <Label>Expense Type</Label>
                <div className="flex items-center space-x-2 p-2 border rounded">
                  {expense.expenseType === 'product' ? (
                    <Package className="h-4 w-4 text-blue-600" />
                  ) : (
                    <Receipt className="h-4 w-4 text-gray-600" />
                  )}
                  <span className="capitalize text-sm">{expense.expenseType}</span>
                  <Badge variant="outline" className="ml-auto">Read-only</Badge>
                </div>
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

        {/* Amount & Tax */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <DollarSign className="h-5 w-5 mr-2" />
              Amount & Tax
            </CardTitle>
            <CardDescription>
              Update the expense amount and tax details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="taxPercentage">Tax Rate</Label>
                <Select 
                  value={formData.taxPercentage?.toString() || "0"} 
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
                <Label htmlFor="totalAmount">Total Amount (Including Tax) *</Label>
                <Input
                  id="totalAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.totalAmount}
                  onChange={(e) => handleInputChange('totalAmount', parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Expense History */}
        <Card>
          <CardHeader>
            <CardTitle>Expense History</CardTitle>
            <CardDescription>
              Track changes and creation details
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="font-medium text-muted-foreground mb-1">Created</h4>
                <p>{formatDate(expense.createdAt)}</p>
              </div>
              <div>
                <h4 className="font-medium text-muted-foreground mb-1">Last Updated</h4>
                <p>{formatDate(expense.updatedAt)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={!isFormValid() || !hasChanges() || isUpdating}
          >
            {isUpdating ? "Updating..." : "Update Expense"}
          </Button>
        </div>
      </form>
    </div>
  );
}