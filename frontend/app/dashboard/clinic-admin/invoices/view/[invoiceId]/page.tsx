"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole } from "@/store/slices/authSlice";
import {
  useGetInvoiceQuery,
  useSendInvoiceMutation,
} from "@/store/api/invoicesApi";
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  ArrowLeft, 
  Edit, 
  Send, 
  Printer, 
  Download,
  Calendar,
  User,
  DollarSign,
  Hash
} from "lucide-react";
import { useToast } from "@/hooks/useToast";

interface ViewInvoicePageProps {
  params: {
    invoiceId: string;
  };
}

export default function ViewInvoicePage({ params }: ViewInvoicePageProps) {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);

  const [sendInvoice, { isLoading: isSending }] = useSendInvoiceMutation();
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
            You don&apos;t have permission to view invoices.
          </p>
        </div>
      </div>
    );
  }

  const handleSendInvoice = async () => {
    if (!invoice) return;

    try {
      await sendInvoice(invoice.invoiceId).unwrap();
      toast.success("Invoice sent", `Invoice ${invoice.invoiceNumber} has been sent successfully.`);
    } catch (error) {
      toast.error("Error", "Failed to send invoice. Please try again.");
    }
  };

  const handleEditInvoice = () => {
    if (invoice) {
      router.push(`/dashboard/clinic-admin/invoices/edit/${invoice.invoiceId}`);
    }
  };

  const handlePrintInvoice = () => {
    if (invoice) {
      window.print();
      toast.success("Print", `Printing invoice ${invoice.invoiceNumber}...`);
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

  const isOverdue = (invoice: any) => {
    const dueDate = new Date(invoice.dueDate);
    const today = new Date();
    return dueDate < today && invoice.status !== 'paid' && invoice.status !== 'cancelled';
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
            onClick={() => router.push("/dashboard/clinic-admin/invoices")}
          >
            Back to Invoices
          </Button>
        </div>
      </div>
    );
  }

  const invoice = invoiceData.invoice;

  return (
    <div className="flex-1 space-y-6 p-6 print:p-4">
      {/* Header - Hidden in print */}
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            onClick={() => router.push("/dashboard/clinic-admin/invoices")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Invoices
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Invoice Details</h1>
            <p className="text-muted-foreground">
              View and manage invoice information
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex space-x-2">
          <Button variant="outline" onClick={handleEditInvoice}>
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
          {invoice.status === 'pending' && (
            <Button onClick={handleSendInvoice} disabled={isSending}>
              {isSending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Invoice
                </>
              )}
            </Button>
          )}
          <Button variant="outline" onClick={handlePrintInvoice}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
        </div>
      </div>

      {/* Invoice Content */}
      <div className="space-y-6">
        {/* Invoice Header */}
        <Card>
          <CardContent className="p-8">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h1 className="text-4xl font-bold text-foreground mb-2">INVOICE</h1>
                <div className="flex items-center space-x-4 text-muted-foreground">
                  <div className="flex items-center">
                    <Hash className="h-4 w-4 mr-1" />
                    <span>{invoice.invoiceNumber}</span>
                  </div>
                  <Badge className={getStatusColor(invoice.status)}>
                    {invoice.status.toUpperCase()}
                  </Badge>
                  {isOverdue(invoice) && (
                    <Badge variant="destructive">OVERDUE</Badge>
                  )}
                </div>
              </div>
              
              <div className="text-right">
                <h2 className="text-2xl font-bold text-foreground mb-1">Your Clinic</h2>
                <p className="text-muted-foreground">Healthcare Services</p>
              </div>
            </div>

            {/* Invoice Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
              <div>
                <h3 className="font-semibold text-foreground mb-3 flex items-center">
                  <User className="h-4 w-4 mr-2" />
                  Bill To
                </h3>
                <div className="text-muted-foreground">
                  <p className="font-medium text-foreground">{invoice.patientName}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-foreground mb-3 flex items-center">
                  <Calendar className="h-4 w-4 mr-2" />
                  Invoice Details
                </h3>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Issue Date:</span>
                    <span>{formatDate(invoice.issueDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Due Date:</span>
                    <span className={isOverdue(invoice) ? "text-red-600 font-medium" : ""}>
                      {formatDate(invoice.dueDate)}
                    </span>
                  </div>
                  {invoice.sentDate && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Sent Date:</span>
                      <span>{formatDate(invoice.sentDate)}</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-foreground mb-3 flex items-center">
                  <DollarSign className="h-4 w-4 mr-2" />
                  Amount Summary
                </h3>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span>{formatCurrency(invoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax:</span>
                    <span>{formatCurrency(invoice.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-lg border-t pt-1">
                    <span>Total:</span>
                    <span>{formatCurrency(invoice.total)}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Invoice Items */}
        <Card>
          <CardHeader>
            <CardTitle>Items & Services</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-20">Quantity</TableHead>
                  <TableHead className="w-24">Unit Price</TableHead>
                  <TableHead className="w-24 text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.items.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{item.description}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(item.quantity * item.unitPrice)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Invoice Totals */}
            <div className="flex justify-end mt-6">
              <div className="w-64 space-y-2">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(invoice.subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>{invoice.taxName} ({(invoice.taxRate * 100).toFixed(1)}%):</span>
                  <span>{formatCurrency(invoice.taxAmount)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Total:</span>
                  <span>{formatCurrency(invoice.total)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notes */}
        {invoice.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground whitespace-pre-wrap">{invoice.notes}</p>
            </CardContent>
          </Card>
        )}

        {/* Invoice Footer - Print Only */}
        <div className="hidden print:block mt-8 pt-4 border-t text-center text-sm text-muted-foreground">
          <p>Thank you for your business!</p>
          <p className="mt-2">
            Invoice generated on {new Date().toLocaleDateString()}
          </p>
        </div>
      </div>
    </div>
  );
}