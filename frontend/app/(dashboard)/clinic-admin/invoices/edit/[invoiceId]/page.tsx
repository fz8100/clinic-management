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
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          onClick={() => router.push("/clinic-admin/invoices")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Invoices
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground">Edit Invoice</h1>
          <div className="flex items-center space-x-2 mt-1">
            <p className="text-muted-foreground">
              Invoice: {invoice.invoiceNumber} • Created: {formatDate(invoice.issueDate)}
            </p>
            <Badge className={getStatusColor(invoice.status)}>
              {invoice.status}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Invoice Details</CardTitle>
              <CardDescription>
                Update the invoice information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="patientName">Patient Name *</Label>
                  <Input
                    id="patientName"
                    type="text"
                    value={formData.patientName}
                    onChange={(e) => handleInputChange("patientName", e.target.value)}
                    placeholder="Patient name"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="country">Country *</Label>
                    <Select
                      value={formData.country}
                      onValueChange={(value) => handleInputChange("country", value)}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.map((country) => (
                          <SelectItem key={country.code} value={country.code}>
                            {country.name} ({country.taxName}: {(country.taxRate * 100).toFixed(1)}%)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value: "pending" | "sent" | "paid" | "overdue" | "cancelled") => 
                        handleInputChange("status", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="sent">Sent</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="overdue">Overdue</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dueDate">Due Date *</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => handleInputChange("dueDate", e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => handleInputChange("notes", e.target.value)}
                    placeholder="Enter any additional notes"
                    rows={3}
                  />
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Invoice Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Invoice Items</span>
                <div className="flex space-x-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setIsProductPopupOpen(true)}
                  >
                    <Package className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={addItem}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </div>
              </CardTitle>
              <CardDescription>
                Update items and services on the invoice
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {items.map((item, index) => (
                  <div key={index} className="flex items-center space-x-2 p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <Input
                          placeholder="Item description *"
                          value={item.description}
                          onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                          required
                          className={item.productId ? "bg-green-50 border-green-200" : ""}
                        />
                        {item.productId && (
                          <Package className="h-4 w-4 text-green-600" title="From Inventory" />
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
                      />
                    </div>
                    <div className="w-24">
                      <Input
                        type="number"
                        placeholder="Price"
                        min="0"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                        required
                      />
                    </div>
                    <div className="w-24 text-right">
                      <span className="font-medium">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </span>
                    </div>
                    {items.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/clinic-admin/invoices")}
              disabled={isUpdating}
            >
              Cancel
            </Button>
            <Button type="submit" onClick={handleSubmit} disabled={isUpdating}>
              {isUpdating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Updating...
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
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calculator className="h-5 w-5 mr-2" />
                Invoice Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Tax ({selectedCountry?.taxName || 'Tax'})@{(taxRate * 100).toFixed(1)}%:
                    </span>
                    <span>{formatCurrency(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-semibold border-t pt-2">
                    <span>Total:</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <h4 className="font-medium text-sm mb-2">Patient</h4>
                  <p className="text-sm">{formData.patientName}</p>
                </div>

                <div className="pt-2">
                  <h4 className="font-medium text-sm mb-2">Status</h4>
                  <Badge className={getStatusColor(formData.status)}>
                    {formData.status}
                  </Badge>
                </div>

                {formData.dueDate && (
                  <div className="pt-2">
                    <h4 className="font-medium text-sm mb-2">Due Date</h4>
                    <p className="text-sm">{new Date(formData.dueDate).toLocaleDateString()}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Tax Information */}
          {selectedCountry && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Tax Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Country:</span>
                    <span>{selectedCountry.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax Type:</span>
                    <span>{selectedCountry.taxName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax Rate:</span>
                    <span>{(selectedCountry.taxRate * 100).toFixed(1)}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Original Invoice Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Invoice History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Invoice #:</span>
                  <span>{invoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Issue Date:</span>
                  <span>{formatDate(invoice.issueDate)}</span>
                </div>
                {invoice.sentDate && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sent Date:</span>
                    <span>{formatDate(invoice.sentDate)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last Updated:</span>
                  <span>{formatDate(invoice.updatedAt)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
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