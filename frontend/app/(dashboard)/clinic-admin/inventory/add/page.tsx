"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectUserClinic } from "@/store/slices/authSlice";
import {
  useCreateInventoryItemMutation,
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
import { designSystem, getColorScheme } from '@/lib/designSystem';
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
import { Package, ArrowLeft, Upload, Save } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import ImageUpload from "@/components/ImageUpload";

export default function AddInventoryPage() {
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
  });

  const [createInventoryItem, { isLoading: isCreating }] = useCreateInventoryItemMutation();
  const { data: categoriesData } = useGetCategoriesQuery();
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);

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
            You don&apos;t have permission to add inventory items.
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.productName || !formData.category) {
      toast.error("Product name and category are required.");
      return;
    }

    try {
      const result = await createInventoryItem({
        productName: formData.productName,
        category: formData.category,
        description: formData.description,
        quantity: Number(formData.quantity),
        unitPrice: Number(formData.unitPrice),
        supplier: formData.supplier,
        expiryDate: formData.expiryDate || undefined,
        minimumStock: Number(formData.minimumStock),
        imageUrl: formData.imageUrl || undefined,
      }).unwrap();

      if (result && result.product && result.product.productId) {
        setCreatedProductId(result.product.productId);
        toast.success("Product has been added successfully! You can now upload a product image.");
      } else {
        console.error('Invalid API response structure:', result);
        toast.error('Product created but unable to proceed with image upload. Please refresh the page.');
      }
    } catch (error) {
      console.error('Product creation error:', error);
      toast.error("Failed to add product. Please try again.");
    }
  };

  const handleImageUploaded = (imageUrl: string) => {
    setFormData(prev => ({
      ...prev,
      imageUrl: imageUrl
    }));
  };

  const handleFinish = () => {
    router.push("/clinic-admin/inventory");
  };

  return (
    <div className="h-full space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Modern Header */}
      <ModernPageHeader
        title="Add New Product"
        description="Add a new medical supply, equipment, or medication to your inventory system"
        icon={Package}
        variant="primary"
        breadcrumb={[
          { label: "Inventory Management", href: "/clinic-admin/inventory" },
          { label: "Add Product" }
        ]}
        actions={
          <Button
            variant="outline"
            onClick={() => router.push("/clinic-admin/inventory")}
            className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Inventory
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Modern Main Form */}
        <div className="lg:col-span-2">
          <ModernSectionCard 
            title="Product Information"
            description="Complete product details including pricing, quantities, and supplier information"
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

                <div className="space-y-2">
                  <Label htmlFor="expiryDate">Expiry Date (Optional)</Label>
                  <Input
                    id="expiryDate"
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => handleInputChange("expiryDate", e.target.value)}
                  />
                </div>

                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-gray-200">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/clinic-admin/inventory")}
                    disabled={isCreating}
                    className="w-full sm:w-auto h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
                  >
                    Cancel
                  </Button>
                  {createdProductId ? (
                    <Button 
                      type="button" 
                      onClick={handleFinish}
                      className="w-full sm:w-auto h-11 px-8 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      Finish & Go to Inventory
                    </Button>
                  ) : (
                    <Button 
                      type="submit" 
                      disabled={isCreating}
                      className="w-full sm:w-auto h-11 px-8 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isCreating ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                          Adding Product...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Add Product
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </form>
            </div>
          </ModernSectionCard>
        </div>

        {/* Modern Image Upload Sidebar */}
        <div className="space-y-6">
          <ModernSectionCard 
            title="Product Image"
            description="Upload a high-quality image to help identify this product in your inventory"
            icon={Upload}
          >
            <div className="p-6">
              {createdProductId ? (
                <ImageUpload
                  currentImageUrl={formData.imageUrl}
                  onImageUploaded={handleImageUploaded}
                  uploadEndpoint={`/api/inventory-images/upload/${createdProductId}`}
                  maxSizeMB={5}
                  label=""
                  placeholder="Upload product image"
                />
              ) : (
                <div className="space-y-4">
                  {/* Modern Image Preview */}
                  <div className="aspect-square rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 hover:border-blue-400 transition-colors duration-200">
                    {formData.imageUrl ? (
                      <Image
                        src={formData.imageUrl}
                        alt="Product preview"
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover rounded-xl shadow-sm"
                      />
                    ) : (
                      <div className="text-center">
                        <div className="w-12 h-12 mx-auto mb-3 bg-gray-200 rounded-full flex items-center justify-center">
                          <Upload className="h-6 w-6 text-gray-500" />
                        </div>
                        <p className="text-sm font-medium text-gray-700 mb-1">No image selected</p>
                        <p className="text-xs text-gray-500">Upload after creating product</p>
                      </div>
                    )}
                  </div>

                  {/* Modern Image URL Input */}
                  <div className="space-y-2">
                    <Label htmlFor="imageUrl" className="text-sm font-medium text-gray-700">Image URL (Optional)</Label>
                    <Input
                      id="imageUrl"
                      type="url"
                      value={formData.imageUrl}
                      onChange={(e) => handleInputChange("imageUrl", e.target.value)}
                      placeholder="https://example.com/image.jpg"
                      className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    />
                    <p className="text-xs text-gray-600">
                      📝 You can add an image URL now, or upload an image file after creating the product
                    </p>
                  </div>
                </div>
              )}
            </div>
          </ModernSectionCard>

          {/* Modern Summary Card */}
          <ModernSectionCard 
            title="Inventory Summary"
            description="Quick overview of the product value and quantities"
            icon={Package}
          >
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="text-sm font-medium text-blue-700">Quantity:</span>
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
              </div>
            </div>
          </ModernSectionCard>
        </div>
      </div>
    </div>
  );
}