"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Minus } from "lucide-react";
import type { SelectedProduct } from "./types";

interface QuantityUpdaterProps {
  selectedProducts: SelectedProduct[];
  onQuantityChange: (productId: string, newQuantity: number) => void;
}

export const QuantityUpdater: React.FC<QuantityUpdaterProps> = ({
  selectedProducts,
  onQuantityChange,
}) => {
  if (selectedProducts.length === 0) return null;

  return (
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
                    onClick={() => onQuantityChange(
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
                    onChange={(e) => onQuantityChange(
                      selected.product.productId,
                      parseInt(e.target.value) || 0
                    )}
                    className="w-20 text-center"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onQuantityChange(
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
  );
};