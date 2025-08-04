"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectUserClinic } from "@/store/slices/authSlice";
import {
  useGetInventoryQuery,
  useGetCategoriesQuery,
  useDeleteInventoryItemMutation,
  type InventoryProduct,
  type Category,
} from "@/store/api/inventoryApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ModernPageHeader,
  ModernSectionCard,
  ModernStatsCard,
} from "@/components/ui/modern/ModernComponents";
import {
  designSystem,
  getColorScheme,
  getStatusColor,
} from "@/lib/designSystem";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  Search,
  Filter,
  Plus,
  Eye,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  BarChart3,
  AlertTriangle,
  DollarSign,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/useToast";

const ITEMS_PER_PAGE = 10;

export default function InventoryPage() {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const clinicId = useAppSelector(selectUserClinic);

  // State for filters and pagination
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);

  // State for modals and dialogs
  const [viewSidebarOpen, setViewSidebarOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<InventoryProduct | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] =
    useState<InventoryProduct | null>(null);
  const [productDetailsExpanded, setProductDetailsExpanded] = useState(false);

  const [deleteInventoryItem, { isLoading: isDeleting }] =
    useDeleteInventoryItemMutation();

  // Calculate pagination offset
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  // Fetch data - moved before conditional return
  const { data: categoriesData } = useGetCategoriesQuery();
  const {
    data: inventoryData,
    isLoading,
    error,
  } = useGetInventoryQuery(
    clinicId
      ? {
          clinicId,
          search: search || undefined,
          category: categoryFilter || undefined,
          limit: ITEMS_PER_PAGE,
          offset,
        }
      : undefined,
    { skip: !clinicId }
  );

  // Access control
  if (userRole !== "clinic_admin" && userRole !== "super_admin") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to access inventory management.
          </p>
        </div>
      </div>
    );
  }

  // Process data
  const categories = categoriesData?.categories || [];
  const products = inventoryData?.inventory || [];
  const totalPages = Math.ceil((inventoryData?.count || 0) / ITEMS_PER_PAGE);
  const hasMore = inventoryData?.hasMore || false;

  // Helper functions
  const getInventoryStatusColor = (status: string): 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary' | 'neutral' => {
    switch (status) {
      case "active":
        return "success";
      case "inactive":
        return "warning";
      case "discontinued":
        return "danger";
      default:
        return "neutral";
    }
  };

  const isLowStock = (product: InventoryProduct) => {
    return product.quantity <= product.minimumStock;
  };

  const getInventoryStats = () => {
    const totalProducts = products.length;
    const lowStockItems = products.filter((p) => isLowStock(p)).length;
    const activeProducts = products.filter((p) => p.status === "active").length;
    const totalValue = products.reduce(
      (sum, p) => sum + p.quantity * p.unitPrice,
      0
    );

    return { totalProducts, lowStockItems, activeProducts, totalValue };
  };

  const stats = getInventoryStats();

  const getCategoryLabel = (categoryValue: string) => {
    const category = categories.find((c) => c.value === categoryValue);
    return category?.label || categoryValue;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Event handlers
  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleCategoryFilter = (value: string) => {
    setCategoryFilter(value === "all" ? "" : value);
    setCurrentPage(1);
  };

  const handleViewProduct = (product: InventoryProduct) => {
    setSelectedProduct(product);
    setViewSidebarOpen(true);
  };

  const handleEditProduct = (product: InventoryProduct) => {
    router.push(`/clinic-admin/inventory/edit/${product.productId}`);
  };

  const handleDeleteProduct = (product: InventoryProduct) => {
    setProductToDelete(product);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;

    try {
      await deleteInventoryItem(productToDelete.productId).unwrap();
      toast.success("Product has been successfully deleted.");
      setDeleteDialogOpen(false);
      setProductToDelete(null);
    } catch (error) {
      toast.error("Failed to delete product. Please try again.");
    }
  };

  const handleAddProduct = () => {
    router.push("/clinic-admin/inventory/add");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">
            Loading inventory...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Error loading inventory
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Please try refreshing the page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Modern Header with Stats */}
      <ModernPageHeader
        title="Inventory Management"
        description="Comprehensive medical supplies, equipment, and medication inventory tracking system"
        icon={Package}
        variant="primary"
        breadcrumb={[{ label: "Inventory Management" }]}
        stats={[
          {
            label: "Total Products",
            value: stats.totalProducts.toString(),
            icon: Package,
            color: "blue",
          },
          {
            label: "Low Stock Items",
            value: stats.lowStockItems.toString(),
            icon: AlertTriangle,
            color: "red",
          },
          {
            label: "Active Products",
            value: stats.activeProducts.toString(),
            icon: BarChart3,
            color: "green",
          },
          {
            label: "Total Value",
            value: formatCurrency(stats.totalValue),
            icon: DollarSign,
            color: "purple",
          },
        ]}
        actions={
          <Button
            onClick={handleAddProduct}
            className="h-11 px-6 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Product
          </Button>
        }
      />

      {/* Modern Filters */}
      <ModernSectionCard
        title="Search & Filters"
        description="Find products by name, category, or other criteria for efficient inventory management"
        icon={Filter}
        actions={
          <span className="text-sm font-medium text-gray-600">
            {inventoryData?.count || 0} products found
          </span>
        }
      >
        <div className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Modern Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products by name, description, or supplier..."
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-10 h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
              </div>
            </div>

            {/* Modern Category Filter */}
            <div className="w-full md:w-64">
              <Select
                value={categoryFilter || "all"}
                onValueChange={handleCategoryFilter}
              >
                <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">📦 All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      📋 {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </ModernSectionCard>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle>Products</CardTitle>
          <CardDescription>
            {inventoryData?.count || 0} product(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                        <Package className="h-8 w-8 text-gray-500" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        No products found
                      </h3>
                      <p className="text-sm text-gray-600 mb-6">
                        {search || categoryFilter
                          ? "Try adjusting your search or filters to find the products you're looking for."
                          : "Get started by adding your first product to the inventory."}
                      </p>
                      {!search && !categoryFilter && (
                        <Button
                          onClick={handleAddProduct}
                          className="h-11 px-6 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add First Product
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((product) => (
                    <TableRow key={product.productId}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {product.productName}
                          </span>
                          {product.description && (
                            <span className="text-sm text-muted-foreground">
                              {product.description.slice(0, 50)}
                              {product.description.length > 50 ? "..." : ""}
                            </span>
                          )}
                          {isLowStock(product) && (
                            <div className="flex items-center text-amber-600 text-xs mt-1">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Low Stock
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getCategoryLabel(product.category)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span>{product.quantity}</span>
                          <span className="text-xs text-muted-foreground">
                            Min: {product.minimumStock}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{formatCurrency(product.unitPrice)}</TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                            getColorScheme(
                              getInventoryStatusColor(product.status)
                            ).bg
                          } ${
                            getColorScheme(
                              getInventoryStatusColor(product.status)
                            ).text
                          } ${
                            getColorScheme(
                              getInventoryStatusColor(product.status)
                            ).border
                          }`}
                        >
                          <div
                            className={`w-2 h-2 rounded-full mr-2 ${getColorScheme(
                              getInventoryStatusColor(product.status)
                            )
                              .bg.replace("bg-", "bg-")
                              .replace("-50", "-500")}`}
                          ></div>
                          {product.status.charAt(0).toUpperCase() +
                            product.status.slice(1)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewProduct(product)}
                            className="h-9 w-9 p-0 hover:bg-blue-100 hover:text-blue-700 rounded-lg transition-all duration-200"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditProduct(product)}
                            className="h-9 w-9 p-0 hover:bg-emerald-100 hover:text-emerald-700 rounded-lg transition-all duration-200"
                            title="Edit Product"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteProduct(product)}
                            className="h-9 w-9 p-0 hover:bg-red-100 hover:text-red-700 rounded-lg transition-all duration-200"
                            title="Delete Product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Modern Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
              <div className="text-sm font-medium text-gray-600">
                Showing page {currentPage} of {totalPages} (
                {inventoryData?.count || 0} total products)
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentPage === 1}
                  className="h-9 px-4 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <div className="flex items-center px-3 py-1 bg-blue-50 border border-blue-200 rounded-lg">
                  <span className="text-sm font-semibold text-blue-700">
                    {currentPage}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                  }
                  disabled={currentPage === totalPages || !hasMore}
                  className="h-9 px-4 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Product Sidebar */}
      <Sheet open={viewSidebarOpen} onOpenChange={setViewSidebarOpen}>
        <SheetContent side="right" className="w-96 overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Product Details</SheetTitle>
            <SheetDescription>
              View detailed information about this product
            </SheetDescription>
          </SheetHeader>

          {selectedProduct && (
            <div className="mt-6 space-y-6">
              {/* Product Image */}
              {selectedProduct.imageUrl && (
                <div className="aspect-square rounded-lg overflow-hidden bg-gray-100">
                  <Image
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.productName}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>
              )}

              {/* Basic Info */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-lg">
                    {selectedProduct.productName}
                  </h3>
                  <p className="text-muted-foreground">
                    {getCategoryLabel(selectedProduct.category)}
                  </p>
                </div>

                {selectedProduct.description && (
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Description
                    </h4>
                    <p className="text-sm">{selectedProduct.description}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Quantity
                    </h4>
                    <p className="text-2xl font-semibold">
                      {selectedProduct.quantity}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Unit Price
                    </h4>
                    <p className="text-2xl font-semibold">
                      {formatCurrency(selectedProduct.unitPrice)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Min Stock
                    </h4>
                    <p className="text-sm">{selectedProduct.minimumStock}</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Status
                    </h4>
                    <Badge className={getStatusColor(selectedProduct.status)}>
                      {selectedProduct.status}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Stock Chart Placeholder */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-sm">
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Stock Level Chart
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-32 bg-gray-50 rounded flex items-center justify-center">
                    <p className="text-sm text-muted-foreground">
                      Chart visualization placeholder
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Additional Details */}
              <Collapsible
                open={productDetailsExpanded}
                onOpenChange={setProductDetailsExpanded}
              >
                <CollapsibleTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    <span>Additional Details</span>
                    {productDetailsExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2 space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <h4 className="font-medium text-muted-foreground mb-1">
                        Supplier
                      </h4>
                      <p>{selectedProduct.supplier || "Not specified"}</p>
                    </div>
                    {selectedProduct.expiryDate && (
                      <div>
                        <h4 className="font-medium text-muted-foreground mb-1">
                          Expiry Date
                        </h4>
                        <p>{formatDate(selectedProduct.expiryDate)}</p>
                      </div>
                    )}
                    <div>
                      <h4 className="font-medium text-muted-foreground mb-1">
                        Created
                      </h4>
                      <p>{formatDate(selectedProduct.createdAt)}</p>
                    </div>
                    <div>
                      <h4 className="font-medium text-muted-foreground mb-1">
                        Last Updated
                      </h4>
                      <p>{formatDate(selectedProduct.updatedAt)}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-muted-foreground mb-1">
                      Total Value
                    </h4>
                    <div className="flex items-center text-lg font-semibold text-green-600">
                      <DollarSign className="h-4 w-4 mr-1" />
                      {formatCurrency(
                        selectedProduct.quantity * selectedProduct.unitPrice
                      )}
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;
              {productToDelete?.productName}&quot;? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
