"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole } from "@/store/slices/authSlice";
import {
  useGetInvoiceQuery,
  useUpdateInvoiceMutation,
  useGetTaxRatesQuery,
} from "@/store/api/invoicesApi";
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
import { Badge } from "@/components/ui/badge";
import { FileText, ArrowLeft, Plus, Trash2, Save, Calculator, Package } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import ProductSearchPopup from "@/components/ui/product-search-popup";
import type { InventoryProduct } from "@/store/api/inventoryApi";

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  productId?: string; // Add product ID for inventory tracking
}

interface EditInvoicePageProps {
  params: {
    invoiceId: string;
  };
}

export default function EditInvoicePage({ params }: EditInvoicePageProps) {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);

  const [formData, setFormData] = useState({
    patientName: "",
    country: "US",
    dueDate: "",
    status: "pending" as "pending" | "sent" | "paid" | "overdue" | "cancelled",
    notes: "",
  });

  const [items, setItems] = useState<InvoiceItem[]>([
    { description: "", quantity: 1, unitPrice: 0 }
  ]);

  const [isProductPopupOpen, setIsProductPopupOpen] = useState(false);

  // Mutations and data fetching - moved before conditional return
  const [updateInvoice, { isLoading: isUpdating }] = useUpdateInvoiceMutation();
  const { data: taxRatesData } = useGetTaxRatesQuery();
  const { 
    data: invoiceData, 
    isLoading: isLoadingInvoice, 
    error: invoiceError 
  } = useGetInvoiceQuery(params.invoiceId);

  // Load invoice data into form when available
  useEffect(() => {
    if (invoiceData?.invoice) {
      const invoice = invoiceData.invoice;
      setFormData({
        patientName: invoice.patientName,
        country: invoice.country,
        dueDate: invoice.dueDate.split('T')[0], // Convert to YYYY-MM-DD format
        status: invoice.status as "pending" | "sent" | "paid" | "overdue" | "cancelled",
        notes: invoice.notes,
      });
      setItems(invoice.items);
    }
  }, [invoiceData]);

  // Access control
  if (userRole !== "clinic_admin" && userRole !== "super_admin") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to edit invoices.
          </p>
        </div>
      </div>
    );
  }

  const countries = taxRatesData?.countries || [];

  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const selectedCountry = countries.find(c => c.code === formData.country);
  const taxRate = selectedCountry?.taxRate || 0;
  const taxAmount = subtotal * taxRate;
  const total = subtotal + taxAmount;

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const newItems = [...items];
    newItems[index] = { 
      ...newItems[index], 
      [field]: field === 'quantity' || field === 'unitPrice' ? Number(value) : value 
    };
    setItems(newItems);
  };

  const addItem = () => {
    setItems([...items, { description: "", quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleAddProducts = (selectedProducts: (InventoryProduct & { selectedQuantity: number })[]) => {
    const newItems = selectedProducts.map(product => ({
      description: product.productName,
      quantity: product.selectedQuantity,
      unitPrice: product.unitPrice,
      productId: product.productId,
    }));

    setItems(prevItems => [
      ...prevItems.filter(item => item.description.trim() !== ""), // Remove empty items
      ...newItems
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.dueDate || items.some(item => !item.description)) {
      toast.error("Please fill in all required fields and item descriptions.");
      return;
    }

    try {
      await updateInvoice({
        invoiceId: params.invoiceId,
        data: {
          patientName: formData.patientName,
          items: items.filter(item => item.description.trim() !== ""),
          country: formData.country,
          dueDate: formData.dueDate,
          status: formData.status,
          notes: formData.notes,
        },
      }).unwrap();

      toast.success("Invoice has been updated successfully.");

      router.push("/clinic-admin/invoices");
    } catch (error) {
      toast.error("Failed to update invoice. Please try again.");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "sent":
        return "bg-blue-100 text-blue-800";
      case "paid":
        return "bg-green-100 text-green-800";
      case "overdue":
        return "bg-red-100 text-red-800";
      case "cancelled":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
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

  if (isLoadingInvoice) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">Loading invoice...</p>
        </div>
      </div>
    );
  }

  if (invoiceError || !invoiceData?.invoice) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Invoice Not Found
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The invoice you&apos;re looking for doesn&apos;t exist.
          </p>
          <Button
            className="mt-4"
            onClick={() => router.push("/clinic-admin/invoices")}
          >
            Back to Invoices
          </Button>
        </div>
      </div>
    );
  }

  const invoice = invoiceData.invoice;

  return (
    <div className="h-full space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Modern Header */}
      <ModernPageHeader
        title="Edit Invoice"
        description={`Update invoice details and billing information for ${invoice.invoiceNumber} • Created: ${formatDate(invoice.issueDate)}`}
        icon={FileText}
        variant="primary"
        actions={
          <div className="flex items-center space-x-3">
            <Badge className={getStatusColor(invoice.status)}>
              📋 {invoice.status}
            </Badge>
            <Button
              variant="outline"
              onClick={() => router.push("/clinic-admin/invoices")}
              className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Invoices
            </Button>
          </div>
        }
      />


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Modern Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <ModernSectionCard 
            title="Invoice Details"
            description="Update patient information, billing country, status, due date, and additional invoice notes"
            icon={FileText}
          >
            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="patientName" className="text-sm font-medium text-gray-700">Patient Name *</Label>
                  <Input
                    id="patientName"
                    type="text"
                    value={formData.patientName}
                    onChange={(e) => handleInputChange("patientName", e.target.value)}
                    placeholder="Patient name"
                    required
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="country" className="text-sm font-medium text-gray-700">Country *</Label>
                    <Select
                      value={formData.country}
                      onValueChange={(value) => handleInputChange("country", value)}
                      required
                    >
                      <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.map((country) => (
                          <SelectItem key={country.code} value={country.code}>
                            🌍 {country.name} ({country.taxName}: {(country.taxRate * 100).toFixed(1)}%)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status" className="text-sm font-medium text-gray-700">Status</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value: "pending" | "sent" | "paid" | "overdue" | "cancelled") => 
                        handleInputChange("status", value)
                      }
                    >
                      <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">⏳ Pending</SelectItem>
                        <SelectItem value="sent">📤 Sent</SelectItem>
                        <SelectItem value="paid">✅ Paid</SelectItem>
                        <SelectItem value="overdue">⚠️ Overdue</SelectItem>
                        <SelectItem value="cancelled">❌ Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dueDate" className="text-sm font-medium text-gray-700">Due Date *</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => handleInputChange("dueDate", e.target.value)}
                    required
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes" className="text-sm font-medium text-gray-700">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => handleInputChange("notes", e.target.value)}
                    placeholder="Enter any additional notes"
                    rows={3}
                    className="border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 resize-none"
                  />
                </div>
              </form>
            </div>
          </ModernSectionCard>

          {/* Invoice Items */}
          <ModernSectionCard 
            title="Invoice Items"
            description="Update items and services on the invoice with detailed pricing and quantity information"
            icon={Package}
            variant="secondary"
            actions={
              <div className="flex space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsProductPopupOpen(true)}
                  className="h-9 px-4 border-2 border-green-300 hover:border-green-400 bg-gradient-to-r from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 text-green-700 hover:text-green-800 transition-all duration-200"
                >
                  <Package className="h-4 w-4 mr-2" />
                  Add Product
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={addItem}
                  className="h-9 px-4 border-2 border-blue-300 hover:border-blue-400 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 text-blue-700 hover:text-blue-800 transition-all duration-200"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </div>
            }
          >
            <div className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className="bg-gradient-to-r from-gray-50 to-slate-50 border-2 border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-all duration-200">
                  <div className="flex items-center space-x-3">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <Input
                          placeholder="Item description *"
                          value={item.description}
                          onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                          required
                          className={`h-11 border-2 transition-all duration-200 ${
                            item.productId 
                              ? "bg-gradient-to-r from-green-50 to-emerald-50 border-green-300 focus:border-green-500 focus:ring-2 focus:ring-green-200" 
                              : "border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                          }`}
                        />
                        {item.productId && (
                          <div className="flex items-center px-2 py-1 bg-green-100 text-green-700 rounded-md text-xs font-medium">
                            <Package className="h-3 w-3 mr-1" />
                            Inventory
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="w-20">
                      <Input
                        type="number"
                        placeholder="Qty"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 1)}
                        required
                        className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 text-center"
                      />
                    </div>
                    <div className="w-28">
                      <Input
                        type="number"
                        placeholder="Price"
                        min="0"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                        required
                        className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 text-right"
                      />
                    </div>
                    <div className="w-28 text-right">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg px-3 py-2">
                        <span className="font-semibold text-blue-800">
                          {formatCurrency(item.quantity * item.unitPrice)}
                        </span>
                      </div>
                    </div>
                    {items.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(index)}
                        className="h-9 w-9 p-0 hover:bg-red-100 hover:text-red-600 transition-all duration-200"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ModernSectionCard>

          <div className="flex justify-end space-x-4 pt-6 border-t-2 border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/clinic-admin/invoices")}
              disabled={isUpdating}
              className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-gray-700 hover:text-gray-800 font-semibold transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button 
              type="submit" 
              onClick={handleSubmit} 
              disabled={isUpdating}
              className="h-11 px-8 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200 border-0"
            >
              {isUpdating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Updating Invoice...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Update Invoice
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Invoice Summary Sidebar */}
        <div className="space-y-6">
          <ModernSectionCard
            title="Invoice Summary"
            description="Real-time calculation of totals, taxes, and billing information"
            icon={Calculator}
            variant="primary"
          >
            <div className="p-6">
              <div className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-600 font-medium">Subtotal:</span>
                    <span className="font-semibold text-gray-800">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-600 font-medium">
                      Tax ({selectedCountry?.taxName || 'Tax'})@{(taxRate * 100).toFixed(1)}%:
                    </span>
                    <span className="font-semibold text-gray-800">{formatCurrency(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-t-2 border-gray-200">
                    <span className="text-lg font-bold text-gray-900">Total:</span>
                    <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      {formatCurrency(total)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t-2 border-gray-200">
                  <h4 className="font-semibold text-sm mb-2 text-gray-700 flex items-center">
                    👥 Patient Details
                  </h4>
                  <p className="text-sm font-medium text-gray-800 bg-gradient-to-r from-blue-50 to-indigo-50 px-3 py-2 rounded-lg border border-blue-200">
                    {formData.patientName}
                  </p>
                </div>

                <div className="pt-2">
                  <h4 className="font-semibold text-sm mb-2 text-gray-700 flex items-center">
                    📋 Status
                  </h4>
                  <Badge className={getStatusColor(formData.status)}>
                    {formData.status}
                  </Badge>
                </div>

                {formData.dueDate && (
                  <div className="pt-2">
                    <h4 className="font-semibold text-sm mb-2 text-gray-700 flex items-center">
                      📅 Due Date
                    </h4>
                    <p className="text-sm font-medium text-gray-800 bg-gradient-to-r from-orange-50 to-amber-50 px-3 py-2 rounded-lg border border-orange-200">
                      {new Date(formData.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </ModernSectionCard>

          {/* Tax Information */}
          {selectedCountry && (
            <ModernSectionCard
              title="Tax Information"
              description="Applicable tax rates and regional billing details"
              icon={Calculator}
              variant="secondary"
            >
              <div className="p-6">
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-600 font-medium flex items-center">
                      🌍 Country:
                    </span>
                    <span className="font-semibold text-gray-800">{selectedCountry.name}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-600 font-medium flex items-center">
                      📊 Tax Type:
                    </span>
                    <span className="font-semibold text-gray-800">{selectedCountry.taxName}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-600 font-medium flex items-center">
                      💰 Tax Rate:
                    </span>
                    <span className="font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                      {(selectedCountry.taxRate * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </ModernSectionCard>
          )}

          {/* Original Invoice Info */}
          <ModernSectionCard
            title="Invoice History"
            description="Original invoice details and modification timestamps"
            icon={FileText}
            variant="tertiary"
          >
            <div className="p-6">
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600 font-medium flex items-center">
                    📝 Invoice #:
                  </span>
                  <span className="font-semibold text-gray-800 bg-gradient-to-r from-gray-50 to-slate-50 px-2 py-1 rounded border">{invoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600 font-medium flex items-center">
                    📅 Issue Date:
                  </span>
                  <span className="font-semibold text-gray-800">{formatDate(invoice.issueDate)}</span>
                </div>
                {invoice.sentDate && (
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-600 font-medium flex items-center">
                      📤 Sent Date:
                    </span>
                    <span className="font-semibold text-gray-800">{formatDate(invoice.sentDate)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600 font-medium flex items-center">
                    🔄 Last Updated:
                  </span>
                  <span className="font-semibold text-gray-800">{formatDate(invoice.updatedAt)}</span>
                </div>
              </div>
            </div>
          </ModernSectionCard>
        </div>
      </div>

      {/* Product Search Popup */}
      <ProductSearchPopup
        open={isProductPopupOpen}
        onClose={() => setIsProductPopupOpen(false)}
        onAddProducts={handleAddProducts}
      />
    </div>
  );
}