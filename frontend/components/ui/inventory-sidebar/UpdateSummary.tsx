"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingCart } from "lucide-react";
import type { SelectedProduct } from "./types";

interface UpdateSummaryProps {
  selectedProducts: SelectedProduct[];
}

export const UpdateSummary: React.FC<UpdateSummaryProps> = ({ selectedProducts }) => {
  if (selectedProducts.length === 0) return null;

  const getTotalValue = () => {
    return selectedProducts.reduce((sum, selected) => 
      sum + (selected.newQuantity * selected.product.unitPrice), 0
    );
  };

  const getTotalQuantityChange = () => {
    return selectedProducts.reduce((sum, selected) => sum + selected.quantityChange, 0);
  };

  return (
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
  );
};