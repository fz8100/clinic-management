"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectUserClinic } from "@/store/slices/authSlice";
import {
  useCreatePaymentMutation,
  useGetPaymentTypesQuery,
  useGetPaymentTaxRatesQuery,
} from "@/store/api/paymentsApi";
import { useGetPatientsQuery } from "@/store/api/patientsApi";
import { useGetInvoicesQuery } from "@/store/api/invoicesApi";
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
import { CreditCard, ArrowLeft, Save, Calculator, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/useToast";

export default function AddPaymentPage() {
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
    amount: 0,
    paymentType: "",
    country: "US",
    invoiceId: "",
    description: "",
    referenceNumber: "",
    notes: "",
  });

  const [createPayment, { isLoading: isCreating }] = useCreatePaymentMutation();
  const { data: paymentTypesData } = useGetPaymentTypesQuery();
  const { data: taxRatesData } = useGetPaymentTaxRatesQuery();
  const { data: patientsData } = useGetPatientsQuery(
    clinicId ? { clinicId } : undefined,
    { skip: !clinicId }
  );
  const { data: invoicesData } = useGetInvoicesQuery(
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
          <CreditCard className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to record payments.
          </p>
        </div>
      </div>
    );
  }

  const paymentTypes = paymentTypesData?.paymentTypes || [];
  const countries = taxRatesData?.countries || [];
  const patients = patientsData?.patients || [];
  const invoices = invoicesData?.invoices || [];

  // Calculate tax and total
  const selectedCountry = countries.find(c => c.code === formData.country);
  const taxRate = selectedCountry?.taxRate || 0;
  const taxAmount = formData.amount * taxRate;
  const totalAmount = formData.amount + taxAmount;

  const handleInputChange = (field: string, value: string | number) => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.patientId || !formData.amount || !formData.paymentType) {
      toast.error("Patient, amount, and payment type are required.");
      return;
    }

    try {
      await createPayment({
        patientId: formData.patientId,
        patientName: formData.patientName,
        amount: Number(formData.amount),
        paymentType: formData.paymentType,
        country: formData.country,
        invoiceId: formData.invoiceId && formData.invoiceId !== "none" ? formData.invoiceId : undefined,
        description: formData.description,
        referenceNumber: formData.referenceNumber,
        notes: formData.notes,
      }).unwrap();

      toast.success("Payment has been recorded successfully.");

      router.push("/clinic-admin/payments");
    } catch (error) {
      toast.error("Failed to record payment. Please try again.");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          onClick={() => router.push("/clinic-admin/payments")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Payments
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Record New Payment</h1>
          <p className="text-muted-foreground">
            Record a payment from a patient
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Payment Details</CardTitle>
              <CardDescription>
                Enter the payment information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="patientId">Patient *</Label>
                    <Select
                      value={formData.patientId}
                      onValueChange={handlePatientChange}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select patient" />
                      </SelectTrigger>
                      <SelectContent>
                        {patients.map((patient) => (
                          <SelectItem key={patient.patientId} value={patient.patientId}>
                            {patient.firstName} {patient.lastName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount *</Label>
                    <Input
                      id="amount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.amount}
                      onChange={(e) => handleInputChange("amount", parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="paymentType">Payment Type *</Label>
                    <Select
                      value={formData.paymentType}
                      onValueChange={(value) => handleInputChange("paymentType", value)}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select payment type" />
                      </SelectTrigger>
                      <SelectContent>
                        {paymentTypes.map((paymentType) => (
                          <SelectItem key={paymentType.value} value={paymentType.value}>
                            {paymentType.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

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
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="invoiceId">Related Invoice (Optional)</Label>
                    <Select
                      value={formData.invoiceId}
                      onValueChange={(value) => handleInputChange("invoiceId", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select invoice (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No invoice</SelectItem>
                        {invoices
                          .filter(invoice => invoice.patientId === formData.patientId)
                          .map((invoice) => (
                          <SelectItem key={invoice.invoiceId} value={invoice.invoiceId}>
                            {invoice.invoiceNumber} - {formatCurrency(invoice.total)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="referenceNumber">Reference Number</Label>
                    <Input
                      id="referenceNumber"
                      type="text"
                      value={formData.referenceNumber}
                      onChange={(e) => handleInputChange("referenceNumber", e.target.value)}
                      placeholder="Transaction/Check number"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    type="text"
                    value={formData.description}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    placeholder="Payment description"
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

                <div className="flex justify-end space-x-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/clinic-admin/payments")}
                    disabled={isCreating}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isCreating}>
                    {isCreating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                        Recording...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Record Payment
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Payment Summary Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calculator className="h-5 w-5 mr-2" />
                Payment Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Base Amount:</span>
                    <span>{formatCurrency(formData.amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Tax ({selectedCountry?.taxName || 'Tax'})@{(taxRate * 100).toFixed(1)}%:
                    </span>
                    <span>{formatCurrency(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-semibold border-t pt-2">
                    <span>Total Amount:</span>
                    <span>{formatCurrency(totalAmount)}</span>
                  </div>
                </div>

                {formData.patientName && (
                  <div className="pt-4 border-t">
                    <h4 className="font-medium text-sm mb-2">Patient</h4>
                    <p className="text-sm">{formData.patientName}</p>
                  </div>
                )}

                {formData.paymentType && (
                  <div className="pt-2">
                    <h4 className="font-medium text-sm mb-2">Payment Method</h4>
                    <p className="text-sm">
                      {paymentTypes.find(pt => pt.value === formData.paymentType)?.label || formData.paymentType}
                    </p>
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

          {/* Payment Method Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-sm">
                <DollarSign className="h-4 w-4 mr-2" />
                Payment Methods
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-1">
                  {paymentTypes.map((pt) => (
                    <div 
                      key={pt.value} 
                      className={`p-2 rounded text-center ${
                        formData.paymentType === pt.value 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {pt.label}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tips */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>• Link payments to invoices for better tracking</p>
                <p>• Use reference numbers for check/card payments</p>
                <p>• Tax is automatically calculated based on country</p>
                <p>• All payments are recorded with current timestamp</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}