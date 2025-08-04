"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectUserClinic } from "@/store/slices/authSlice";
import {
  useGetInventoryItemQuery,
  useUpdateInventoryItemMutation,
  useGetCategoriesQuery,
} from "@/store/api/inventoryApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ModernPageHeader, ModernSectionCard, ModernFormSection } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme, getStatusColor } from '@/lib/designSystem';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Package, ArrowLeft, Upload, Save, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import ImageUpload from "@/components/ImageUpload";

interface EditInventoryPageProps {
  params: {
    productId: string;
  };
}

export default function EditInventoryPage({ params }: EditInventoryPageProps) {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const clinicId = useAppSelector(selectUserClinic);

  const [formData, setFormData] = useState({
    productName: "",
    category: "",
    description: "",
    quantity: 0,
    unitPrice: 0,
    supplier: "",
    expiryDate: "",
    minimumStock: 0,
    imageUrl: "",
    status: "active" as "active" | "inactive" | "discontinued",
  });

  // Fetch data and mutations - moved before conditional return
  const [updateInventoryItem, { isLoading: isUpdating }] = useUpdateInventoryItemMutation();
  const { data: categoriesData } = useGetCategoriesQuery();
  const { 
    data: productData, 
    isLoading: isLoadingProduct, 
    error: productError 
  } = useGetInventoryItemQuery(params.productId);

  // Load product data into form when available
  useEffect(() => {
    if (productData?.product) {
      const product = productData.product;
      setFormData({
        productName: product.productName,
        category: product.category,
        description: product.description,
        quantity: product.quantity,
        unitPrice: product.unitPrice,
        supplier: product.supplier,
        expiryDate: product.expiryDate ? product.expiryDate.split('T')[0] : "",
        minimumStock: product.minimumStock,
        imageUrl: product.imageUrl || "",
        status: product.status as "active" | "inactive" | "discontinued",
      });
    }
  }, [productData]);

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
            You don&apos;t have permission to edit inventory items.
          </p>
        </div>
      </div>
    );
  }

  const categories = categoriesData?.categories || [];

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleImageUploaded = (imageUrl: string) => {
    setFormData(prev => ({
      ...prev,
      imageUrl: imageUrl
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.productName || !formData.category) {
      toast.error("Product name and category are required.");
      return;
    }

    try {
      await updateInventoryItem({
        productId: params.productId,
        data: {
          productName: formData.productName,
          category: formData.category,
          description: formData.description,
          quantity: Number(formData.quantity),
          unitPrice: Number(formData.unitPrice),
          supplier: formData.supplier,
          expiryDate: formData.expiryDate || undefined,
          minimumStock: Number(formData.minimumStock),
          imageUrl: formData.imageUrl || undefined,
          status: formData.status,
        },
      }).unwrap();

      toast.success("Product has been updated successfully.");

      router.push("/clinic-admin/inventory");
    } catch (error) {
      toast.error("Failed to update product. Please try again.");
    }
  };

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const isLowStock = () => {
    return formData.quantity <= formData.minimumStock;
  };

  if (isLoadingProduct) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">Loading product...</p>
        </div>
      </div>
    );
  }

  if (productError || !productData?.product) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Product Not Found
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The product you&apos;re looking for doesn&apos;t exist.
          </p>
          <Button
            className="mt-4"
            onClick={() => router.push("/clinic-admin/inventory")}
          >
            Back to Inventory
          </Button>
        </div>
      </div>
    );
  }

  const product = productData.product;

  return (
    <div className="h-full space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Modern Header */}
      <ModernPageHeader
        title={`Edit Product: ${product.productName}`}
        description="Update product information, pricing, stock levels, and manage inventory details"
        icon={Package}
        variant="primary"
        breadcrumb={[
          { label: "Inventory Management", href: "/clinic-admin/inventory" },
          { label: "Edit Product" }
        ]}
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getColorScheme(getInventoryStatusColor(product.status)).bg} ${getColorScheme(getInventoryStatusColor(product.status)).text} ${getColorScheme(getInventoryStatusColor(product.status)).border}`}>
                <div className={`w-1.5 h-1.5 rounded-full mr-1 ${getColorScheme(getInventoryStatusColor(product.status)).bg.replace('bg-', 'bg-').replace('-50', '-500')}`}></div>
                {product.status.charAt(0).toUpperCase() + product.status.slice(1)}
              </span>
              {isLowStock() && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Low Stock
                </span>
              )}
            </div>
            <Button
              variant="outline"
              onClick={() => router.push("/clinic-admin/inventory")}
              className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Inventory
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Modern Main Form */}
        <div className="lg:col-span-2">
          <ModernSectionCard 
            title="Product Information"
            description="Update product details including pricing, quantities, supplier information, and status"
            icon={Package}
          >
            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="productName">Product Name *</Label>
                    <Input
                      id="productName"
                      type="text"
                      value={formData.productName}
                      onChange={(e) => handleInputChange("productName", e.target.value)}
                      placeholder="Enter product name"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category *</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => handleInputChange("category", value)}
                      required
                    >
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
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    placeholder="Enter product description"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity *</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="0"
                      value={formData.quantity}
                      onChange={(e) => handleInputChange("quantity", parseInt(e.target.value) || 0)}
                      placeholder="0"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="unitPrice">Unit Price *</Label>
                    <Input
                      id="unitPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.unitPrice}
                      onChange={(e) => handleInputChange("unitPrice", parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="supplier">Supplier</Label>
                    <Input
                      id="supplier"
                      type="text"
                      value={formData.supplier}
                      onChange={(e) => handleInputChange("supplier", e.target.value)}
                      placeholder="Enter supplier name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="minimumStock">Minimum Stock Level</Label>
                    <Input
                      id="minimumStock"
                      type="number"
                      min="0"
                      value={formData.minimumStock}
                      onChange={(e) => handleInputChange("minimumStock", parseInt(e.target.value) || 0)}
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="expiryDate">Expiry Date (Optional)</Label>
                    <Input
                      id="expiryDate"
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => handleInputChange("expiryDate", e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value: "active" | "inactive" | "discontinued") => 
                        handleInputChange("status", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="discontinued">Discontinued</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-gray-200">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/clinic-admin/inventory")}
                    disabled={isUpdating}
                    className="w-full sm:w-auto h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isUpdating}
                    className="w-full sm:w-auto h-11 px-8 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isUpdating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                        Updating Product...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Update Product
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </ModernSectionCard>
        </div>

        {/* Modern Sidebar */}
        <div className="space-y-6">
          <ModernSectionCard 
            title="Product Image"
            description="Update the product image to help with visual identification in inventory"
            icon={Upload}
          >
            <div className="p-6">
              <ImageUpload
                currentImageUrl={formData.imageUrl}
                onImageUploaded={handleImageUploaded}
                uploadEndpoint={`/api/inventory-images/upload/${params.productId}`}
                maxSizeMB={5}
                label=""
                placeholder="Upload product image"
              />
            </div>
          </ModernSectionCard>

          <ModernSectionCard 
            title="Inventory Summary"
            description="Current stock levels and total value calculation"
            icon={Package}
          >
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="text-sm font-medium text-blue-700">Current Quantity:</span>
                  <span className="text-lg font-bold text-blue-900">{formData.quantity}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                  <span className="text-sm font-medium text-emerald-700">Unit Price:</span>
                  <span className="text-lg font-bold text-emerald-900">${formData.unitPrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg">
                  <span className="text-sm font-semibold text-purple-700">Total Value:</span>
                  <span className="text-xl font-bold text-purple-900">${(formData.quantity * formData.unitPrice).toFixed(2)}</span>
                </div>
                {isLowStock() && (
                  <div className="flex items-center justify-center p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <AlertTriangle className="h-4 w-4 text-amber-600 mr-2" />
                    <span className="text-sm font-semibold text-amber-800">Stock is below minimum level</span>
                  </div>
                )}
              </div>
            </div>
          </ModernSectionCard>

          <ModernSectionCard 
            title="Product History"
            description="Track product creation and modification timeline"
            icon={Package}
          >
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Created:</span>
                  <span className="text-sm font-semibold text-gray-900">{formatDate(product.createdAt)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Last Updated:</span>
                  <span className="text-sm font-semibold text-gray-900">{formatDate(product.updatedAt)}</span>
                </div>
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-blue-700">Product ID:</span>
                    <span className="text-xs font-mono bg-blue-100 text-blue-900 px-2 py-1 rounded">{product.productId}</span>
                  </div>
                </div>
              </div>
            </div>
          </ModernSectionCard>
        </div>
      </div>
    </div>
  );
}