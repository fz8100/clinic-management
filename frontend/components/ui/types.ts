// UI Component Types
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

export interface ProductSearchPopupProps {
  open: boolean;
  onClose: () => void;
  onAddProducts: (products: SelectedProductWithQuantity[]) => void;
}

export interface SelectedProductWithQuantity extends InventoryProduct {
  selectedQuantity: number;
}

export interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
  badge?: string;
}

// Re-export inventory types for backward compatibility
import type { InventoryProduct } from "@/store/api/inventoryApi";
export type { InventoryProduct };