import type { InventoryProduct } from "@/store/api/inventoryApi";

export interface InventoryUpdateSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface SelectedProduct {
  product: InventoryProduct;
  newQuantity: number;
  quantityChange: number;
}

export interface ExpenseData {
  vendor: string;
  category: string;
  totalAmount: number;
  taxPercentage: number;
  notes: string;
  date: string;
}