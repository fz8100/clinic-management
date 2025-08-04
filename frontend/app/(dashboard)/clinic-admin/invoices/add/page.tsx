"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectUserClinic } from "@/store/slices/authSlice";
import {
  useCreateInvoiceMutation,
  useGetTaxRatesQuery,
} from "@/store/api/invoicesApi";
import { useGetPatientsQuery } from "@/store/api/patientsApi";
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

export default function AddInvoicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const clinicId = useAppSelector(selectUserClinic);

  // Get query parameters for pre-filling patient data
  const patientIdParam = searchParams.get('patientId');
  const patientNameParam = searchParams.get('patientName');

  const [formData, setFormData] = useState({
    patientId: patientIdParam || "",
    patientName: patientNameParam ? decodeURIComponent(patientNameParam) : "",
    country: "US",
    dueDate: "",
    notes: "",
  });

  const [items, setItems] = useState<InvoiceItem[]>([
    { description: "", quantity: 1, unitPrice: 0 }
  ]);

  const [isProductPopupOpen, setIsProductPopupOpen] = useState(false);

  const [createInvoice, { isLoading: isCreating }] = useCreateInvoiceMutation();
  const { data: taxRatesData } = useGetTaxRatesQuery();
  const { data: patientsData } = useGetPatientsQuery(
    clinicId ? { clinicId } : undefined,
    { skip: !clinicId }
  );

  // Update form data when URL parameters change
  useEffect(() => {
    if (patientIdParam || patientNameParam) {
      setFormData(prev => ({
        ...prev,
        patientId: patientIdParam || prev.patientId,
        patientName: patientNameParam ? decodeURIComponent(patientNameParam) : prev.patientName
      }));
    }
  }, [patientIdParam, patientNameParam]);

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
            You don&apos;t have permission to create invoices.
          </p>
        </div>
      </div>
    );
  }

  const countries = taxRatesData?.countries || [];
  const patients = patientsData?.patients || [];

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

  const handlePatientChange = (patientId: string) => {
    const patient = patients.find(p => p.patientId === patientId);
    setFormData(prev => ({
      ...prev,
      patientId,
      patientName: patient ? `${patient.firstName} ${patient.lastName}` : ""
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

    if (!formData.patientId || !formData.dueDate || items.some(item => !item.description)) {
      toast.error("Please fill in all required fields and item descriptions.");
      return;
    }

    try {
      await createInvoice({
        patientId: formData.patientId,
        patientName: formData.patientName,
        items: items.filter(item => item.description.trim() !== ""),
        country: formData.country,
        dueDate: formData.dueDate,
        notes: formData.notes,
        // inventoryUpdates: items
        //   .filter(item => item.productId && item.description.trim() !== "")
        //   .map(item => ({
        //     productId: item.productId!,
        //     quantityUsed: item.quantity,
        //   })),
      }).unwrap();

      toast.success("Invoice has been created successfully.");

      router.push("/clinic-admin/invoices");
    } catch (error) {
      toast.error("Failed to create invoice. Please try again.");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  return (
    <div className="h-full space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Modern Header */}
      <ModernPageHeader
        title="Create New Invoice"
        description="Generate professional invoices for patient services with comprehensive billing and tax calculation"
        icon={FileText}
        variant="primary"
        breadcrumb={[
          { label: "Invoice Management", href: "/clinic-admin/invoices" },
          { label: "Create Invoice" }
        ]}
        actions={
          <Button
            variant="outline"
            onClick={() => router.push("/clinic-admin/invoices")}
            className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Invoices
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Modern Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <ModernSectionCard 
            title="Invoice Details"
            description="Complete patient information, billing country, due date, and additional invoice notes"
            icon={FileText}
          >
            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="patientId" className="text-sm font-medium text-gray-700">Patient *</Label>
                    <Select
                      value={formData.patientId}
                      onValueChange={handlePatientChange}
                      required
                    >
                      <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                        <SelectValue placeholder="Select patient" />
                      </SelectTrigger>
                      <SelectContent>
                        {patients.map((patient) => (
                          <SelectItem key={patient.patientId} value={patient.patientId}>
                            👤 {patient.firstName} {patient.lastName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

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
            description="Add items and services to the invoice with detailed pricing and quantity information"
            icon={Package}
            variant="secondary"
            headerActions={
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
            <div className="p-6">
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
            </div>
          </ModernSectionCard>

          <div className="flex justify-end space-x-4 pt-6 border-t-2 border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/clinic-admin/invoices")}
              disabled={isCreating}
              className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-gray-700 hover:text-gray-800 font-semibold transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button 
              type="submit" 
              onClick={handleSubmit} 
              disabled={isCreating}
              className="h-11 px-8 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200 border-0"
            >
              {isCreating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Creating Invoice...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Create Invoice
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

                {formData.patientName && (
                  <div className="pt-4 border-t-2 border-gray-200">
                    <h4 className="font-semibold text-sm mb-2 text-gray-700 flex items-center">
                      👥 Patient Details
                    </h4>
                    <p className="text-sm font-medium text-gray-800 bg-gradient-to-r from-blue-50 to-indigo-50 px-3 py-2 rounded-lg border border-blue-200">
                      {formData.patientName}
                    </p>
                  </div>
                )}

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

          {/* Invoice Preview */}
          <ModernSectionCard
            title="Items Summary"
            description="Quick overview of all invoice line items and quantities"
            icon={Package}
            variant="tertiary"
          >
            <div className="p-6">
              <div className="space-y-2">
                {items.filter(item => item.description.trim() !== "").map((item, index) => (
                  <div key={index} className="flex justify-between items-center py-2 px-3 bg-gradient-to-r from-gray-50 to-slate-50 rounded-lg border border-gray-200">
                    <span className="text-gray-700 font-medium truncate mr-2 flex-1">
                      📰 {item.description || `Item ${index + 1}`}
                    </span>
                    <span className="font-semibold text-gray-800 whitespace-nowrap">
                      {item.quantity} × {formatCurrency(item.unitPrice)}
                    </span>
                  </div>
                ))}
                {items.filter(item => item.description.trim() !== "").length === 0 && (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">
                      No items added yet
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                      Use the buttons above to add items
                    </p>
                  </div>
                )}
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