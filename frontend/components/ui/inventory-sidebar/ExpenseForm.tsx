"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DollarSign, AlertCircle } from "lucide-react";
import type { ExpenseData, SelectedProduct } from "./types";

interface ExpenseFormProps {
  selectedProducts: SelectedProduct[];
  addExpense: boolean;
  onAddExpenseChange: (checked: boolean) => void;
  expenseData: ExpenseData;
  onExpenseDataChange: (data: Partial<ExpenseData>) => void;
  expenseCategories?: { categories?: Array<{ value: string; label: string }> };
  taxRates?: { taxRates?: Array<{ value: number; label: string }> };
}

export const ExpenseForm: React.FC<ExpenseFormProps> = ({
  selectedProducts,
  addExpense,
  onAddExpenseChange,
  expenseData,
  onExpenseDataChange,
  expenseCategories,
  taxRates,
}) => {
  const hasIncreaseInStock = selectedProducts.some(p => p.quantityChange > 0);

  if (!hasIncreaseInStock) return null;

  return (
    <div className="space-y-4">
      <Separator />
      <div className="flex items-center space-x-2">
        <Checkbox
          id="add-expense"
          checked={addExpense}
          onCheckedChange={onAddExpenseChange}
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
                  onChange={(e) => onExpenseDataChange({ vendor: e.target.value })}
                  placeholder="Supplier name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expense-date" className="text-xs">Date *</Label>
                <Input
                  id="expense-date"
                  type="date"
                  value={expenseData.date}
                  onChange={(e) => onExpenseDataChange({ date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expense-category" className="text-xs">Category *</Label>
                <Select
                  value={expenseData.category}
                  onValueChange={(value) => onExpenseDataChange({ category: value })}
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
                  onValueChange={(value) => onExpenseDataChange({ taxPercentage: parseFloat(value) })}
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
                onChange={(e) => onExpenseDataChange({ totalAmount: parseFloat(e.target.value) || 0 })}
                className="bg-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes" className="text-xs">Notes</Label>
              <Textarea
                id="notes"
                value={expenseData.notes}
                onChange={(e) => onExpenseDataChange({ notes: e.target.value })}
                placeholder="Additional notes about this expense..."
                rows={2}
              />
            </div>
          </CardContent>
        </Card>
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
  );
};