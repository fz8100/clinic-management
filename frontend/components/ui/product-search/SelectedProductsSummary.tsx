"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart } from "lucide-react";
import type { SelectedProductWithQuantity } from "./types";

interface SelectedProductsSummaryProps {
  selectedProducts: Map<string, SelectedProductWithQuantity>;
}

export const SelectedProductsSummary: React.FC<SelectedProductsSummaryProps> = ({
  selectedProducts,
}) => {
  if (selectedProducts.size === 0) return null;

  return (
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
  );
};