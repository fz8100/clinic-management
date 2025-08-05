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
  DollarSign,
  Plus,
  Eye,
  Printer,
  Send,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useGetInvoicesQuery } from "@/store/api/invoicesApi";

interface LocalInvoice {
  id: string;
  date: string;
  amount: number;
  status: string;
  description: string;
  dueDate: string;
  items: Array<{
    service: string;
    amount: number;
  }>;
}

interface InvoicesSectionProps {
  patient: any;
}

export default function InvoicesSection({ patient }: InvoicesSectionProps) {
  const router = useRouter();
  
  // Use the invoices API to get patient invoices
  const { data: invoicesData, isLoading } = useGetInvoicesQuery({});

  // Filter invoices for this patient
  const patientInvoices = invoicesData?.invoices?.filter(
    (invoice) => invoice.patientId === patient.patientId
  ) || [];

  const handleCreateInvoice = () => {
    router.push(`/clinic-admin/invoices/add?patientId=${patient.patientId}&patientName=${encodeURIComponent(patient.firstName + ' ' + patient.lastName)}`);
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'paid':
        return 'default';
      case 'pending':
        return 'secondary';
      case 'overdue':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const handlePrintInvoice = (invoice: LocalInvoice) => {
    // TODO: Implement print functionality
    console.log('Printing invoice:', invoice.id);
  };

  const handleSendInvoice = (invoice: LocalInvoice) => {
    // TODO: Implement send functionality
    console.log('Sending invoice:', invoice.id);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>Patient billing history</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={handleCreateInvoice}>
          <Plus className="h-4 w-4 mr-2" />
          Create Invoice
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
            <p className="text-muted-foreground">Loading invoices...</p>
          </div>
        ) : patientInvoices.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <DollarSign className="h-8 w-8 mx-auto mb-2" />
            <p>No invoices found for this patient.</p>
            <p className="text-xs">Click &quot;Create Invoice&quot; to generate a new invoice.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patientInvoices.map((invoice) => (
                  <TableRow key={invoice.invoiceId}>
                    <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                    <TableCell>{new Date(invoice.issueDate).toLocaleDateString()}</TableCell>
                    <TableCell>{invoice.notes || 'Invoice'}</TableCell>
                    <TableCell>${invoice.total.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(invoice.status)}>
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          title="View Details"
                          onClick={() => router.push(`/clinic-admin/invoices/${invoice.invoiceId}`)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handlePrintInvoice(invoice)}
                          title="Print Invoice"
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleSendInvoice(invoice)}
                          title="Send Invoice"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            <div className="flex justify-between items-center pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                Total: {patientInvoices.length} invoice{patientInvoices.length !== 1 ? 's' : ''}
              </div>
              <div className="text-sm font-medium">
                Outstanding: $
                {patientInvoices
                  .filter(inv => inv.status !== 'paid')
                  .reduce((sum, inv) => sum + inv.total, 0)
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