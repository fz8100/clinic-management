"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectUserClinic } from "@/store/slices/authSlice";
import {
  useGetPaymentQuery,
  useUpdatePaymentMutation,
  useGetPaymentTypesQuery,
  useGetPaymentTaxRatesQuery,
} from "@/store/api/paymentsApi";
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
import { CreditCard, ArrowLeft, Save, Calculator, Calendar } from "lucide-react";
import { useToast } from "@/hooks/useToast";

interface EditPaymentPageProps {
  params: {
    paymentId: string;
  };
}

export default function EditPaymentPage({ params }: EditPaymentPageProps) {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const clinicId = useAppSelector(selectUserClinic);

  const [formData, setFormData] = useState({
    patientName: "",
    amount: 0,
    paymentType: "",
    country: "US",
    description: "",
    referenceNumber: "",
    status: "completed" as "completed" | "pending" | "failed" | "refunded",
    notes: "",
  });

  // Mutations and data fetching - moved before conditional return
  const [updatePayment, { isLoading: isUpdating }] = useUpdatePaymentMutation();
  const { data: paymentTypesData } = useGetPaymentTypesQuery();
  const { data: taxRatesData } = useGetPaymentTaxRatesQuery();
  const { 
    data: paymentData, 
    isLoading: isLoadingPayment, 
    error: paymentError 
  } = useGetPaymentQuery(params.paymentId);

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
            You don&apos;t have permission to edit payments.
          </p>
        </div>
      </div>
    );
  }

  const paymentTypes = paymentTypesData?.paymentTypes || [];
  const countries = taxRatesData?.countries || [];

  // Load payment data into form when available
  useEffect(() => {
    if (paymentData?.payment) {
      const payment = paymentData.payment;
      setFormData({
        patientName: payment.patientName,
        amount: payment.amount,
        paymentType: payment.paymentType,
        country: payment.country,
        description: payment.description,
        referenceNumber: payment.referenceNumber,
        status: payment.status as "completed" | "pending" | "failed" | "refunded",
        notes: payment.notes,
      });
    }
  }, [paymentData]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.amount || !formData.paymentType) {
      toast.error("Validation Error", "Amount and payment type are required.");
      return;
    }

    try {
      await updatePayment({
        paymentId: params.paymentId,
        data: {
          patientName: formData.patientName,
          amount: Number(formData.amount),
          paymentType: formData.paymentType,
          country: formData.country,
          description: formData.description,
          referenceNumber: formData.referenceNumber,
          status: formData.status,
          notes: formData.notes,
        },
      }).unwrap();

      toast.success("Success", "Payment has been updated successfully.");

      router.push("/dashboard/clinic-admin/payments");
    } catch (error) {
      toast.error("Error", "Failed to update payment. Please try again.");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "failed":
        return "bg-red-100 text-red-800";
      case "refunded":
        return "bg-purple-100 text-purple-800";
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

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (isLoadingPayment) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">Loading payment...</p>
        </div>
      </div>
    );
  }

  if (paymentError || !paymentData?.payment) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <CreditCard className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Payment Not Found
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The payment you&apos;re looking for doesn&apos;t exist.
          </p>
          <Button
            className="mt-4"
            onClick={() => router.push("/dashboard/clinic-admin/payments")}
          >
            Back to Payments
          </Button>
        </div>
      </div>
    );
  }

  const payment = paymentData.payment;

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          onClick={() => router.push("/dashboard/clinic-admin/payments")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Payments
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground">Edit Payment</h1>
          <div className="flex items-center space-x-2 mt-1">
            <p className="text-muted-foreground">
              Payment Date: {formatDate(payment.paymentDate)}
            </p>
            <Badge className={getStatusColor(payment.status)}>
              {payment.status}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Payment Details</CardTitle>
              <CardDescription>
                Update the payment information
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
                      onValueChange={(value: "completed" | "pending" | "failed" | "refunded") => 
                        handleInputChange("status", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                        <SelectItem value="refunded">Refunded</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                    onClick={() => router.push("/dashboard/clinic-admin/payments")}
                    disabled={isUpdating}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isUpdating}>
                    {isUpdating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Update Payment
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

                <div className="pt-4 border-t">
                  <h4 className="font-medium text-sm mb-2">Patient</h4>
                  <p className="text-sm">{formData.patientName}</p>
                </div>

                <div className="pt-2">
                  <h4 className="font-medium text-sm mb-2">Payment Method</h4>
                  <p className="text-sm">
                    {paymentTypes.find(pt => pt.value === formData.paymentType)?.label || formData.paymentType}
                  </p>
                </div>

                <div className="pt-2">
                  <h4 className="font-medium text-sm mb-2">Status</h4>
                  <Badge className={getStatusColor(formData.status)}>
                    {formData.status}
                  </Badge>
                </div>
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

          {/* Payment History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-sm">
                <Calendar className="h-4 w-4 mr-2" />
                Payment History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Date:</span>
                  <span>{formatDate(payment.paymentDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created:</span>
                  <span>{formatDateTime(payment.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last Updated:</span>
                  <span>{formatDateTime(payment.updatedAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment ID:</span>
                  <span className="text-xs font-mono">{payment.paymentId}</span>
                </div>
                {payment.invoiceId && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Invoice ID:</span>
                    <span className="text-xs font-mono">{payment.invoiceId}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}