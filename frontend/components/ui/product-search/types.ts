import type { InventoryProduct } from "@/store/api/inventoryApi";

export interface SelectedProductWithQuantity extends InventoryProduct {
  selectedQuantity: number;
}

export interface ProductSearchPopupProps {
  open: boolean;
  onClose: () => void;
  onAddProducts: (products: SelectedProductWithQuantity[]) => void;
}