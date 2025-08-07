"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Plus,
  Eye,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useGetPaymentsQuery } from "@/store/api/paymentsApi";

interface Payment {
  id: string;
  date: string;
  amount: number;
  method: string;
  status: string;
  description: string;
  invoiceId?: string;
  referenceNumber?: string;
}

interface PaymentsSectionProps {
  patient: any;
}

export default function PaymentsSection({ patient }: PaymentsSectionProps) {
  const router = useRouter();
  
  // Use the payments API to get patient payments
  const { data: paymentsData, isLoading } = useGetPaymentsQuery({});

  // Filter payments for this patient
  const patientPayments = paymentsData?.payments?.filter(
    (payment) => payment.patientId === patient.patientId
  ) || [];

  const handleCreatePayment = () => {
    router.push(`/clinic-admin/payments/add?patientId=${patient.patientId}&patientName=${encodeURIComponent(patient.firstName + ' ' + patient.lastName)}`);
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'pending':
        return 'secondary';
      case 'failed':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const getMethodBadgeVariant = (method: string) => {
    switch (method.toLowerCase()) {
      case 'credit card':
        return 'default';
      case 'debit card':
        return 'secondary';
      case 'cash':
        return 'outline';
      case 'bank transfer':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Payments</CardTitle>
          <CardDescription>Payment history and records</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={handleCreatePayment}>
          <Plus className="h-4 w-4 mr-2" />
          Record Payment
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
            <p className="text-muted-foreground">Loading payments...</p>
          </div>
        ) : patientPayments.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <CreditCard className="h-8 w-8 mx-auto mb-2" />
            <p>No payments found for this patient.</p>
            <p className="text-xs">Click &quot;Record Payment&quot; to add a new payment.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Payment ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patientPayments.map((payment) => (
                  <TableRow key={payment.paymentId}>
                    <TableCell className="font-medium">{payment.paymentId}</TableCell>
                    <TableCell>{new Date(payment.paymentDate).toLocaleDateString()}</TableCell>
                    <TableCell>{payment.description}</TableCell>
                    <TableCell className="font-medium">${payment.totalAmount.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant={getMethodBadgeVariant(payment.paymentType)}>
                        {payment.paymentType.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(payment.status)}>
                        {payment.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {payment.invoiceId ? (
                        <Button 
                          variant="link" 
                          size="sm" 
                          className="p-0 h-auto"
                          onClick={() => router.push(`/clinic-admin/invoices/${payment.invoiceId}`)}
                        >
                          {payment.invoiceId}
                        </Button>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        title="View Details"
                        onClick={() => router.push(`/clinic-admin/payments/${payment.paymentId}`)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            <div className="flex justify-between items-center pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                Total Payments: {patientPayments.length}
              </div>
              <div className="text-sm font-medium">
                Total Amount: $
                {patientPayments
                  .filter(payment => payment.status === 'completed')
                  .reduce((sum, payment) => sum + payment.totalAmount, 0)
                  .toFixed(2)
                }
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}