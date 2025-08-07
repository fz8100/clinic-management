"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectAccessToken } from "@/store/slices/authSlice";
import {
  useGetInvoiceQuery,
  useSendInvoiceMutation,
  useGenerateInvoicePDFQuery,
  useSendInvoiceEmailMutation,
} from "@/store/api/invoicesApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ModernPageHeader,
  ModernSectionCard,
} from "@/components/ui/modern/ModernComponents";
import {
  designSystem,
  getColorScheme,
  getStatusColor,
} from "@/lib/designSystem";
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
  Hash,
  AlertTriangle,
  Building,
  Receipt,
} from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { getInvoiceStatusColor } from "../../invoice-utils";

interface ViewInvoicePageProps {
  params: {
    invoiceId: string;
  };
}

export default function ViewInvoicePage({ params }: ViewInvoicePageProps) {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const accessToken = useAppSelector(selectAccessToken);

  const [sendInvoice, { isLoading: isSending }] = useSendInvoiceMutation();
  const [sendInvoiceEmail, { isLoading: isSendingEmail }] = useSendInvoiceEmailMutation();
  const {
    data: invoiceData,
    isLoading: isLoadingInvoice,
    error: invoiceError,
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

  const handleSendInvoiceEmail = async () => {
    if (!invoice) return;

    try {
      const patientEmail = invoice.patient?.email || '';
      const patientName = invoice.patient?.firstName || invoice.patientName.split(' ')[0] || 'Patient';
      const clinicName = invoice.clinic?.name || 'Medical Clinic';

      if (!patientEmail) {
        toast.error("Error", "Patient email address is required to send invoice.");
        return;
      }

      await sendInvoiceEmail({
        invoiceId: invoice.invoiceId,
        recipientEmail: patientEmail,
        subject: `Invoice ${invoice.invoiceNumber} from ${clinicName}`,
        message: `Dear ${patientName},\n\nPlease find attached your invoice for recent medical services.\n\nThank you for choosing our medical services.`
      }).unwrap();
      
      toast.success(
        "Invoice emailed",
        `Invoice ${invoice.invoiceNumber} has been sent to ${patientEmail}.`
      );
    } catch (error) {
      console.error('Email send error:', error);
      toast.error("Error", "Failed to send invoice via email. Please try again.");
    }
  };

  const handleSendInvoice = async () => {
    if (!invoice) return;

    try {
      await sendInvoice(invoice.invoiceId).unwrap();
      toast.success(
        "Invoice sent",
        `Invoice ${invoice.invoiceNumber} has been sent successfully.`
      );
    } catch (error) {
      toast.error("Error", "Failed to send invoice. Please try again.");
    }
  };

  const handleEditInvoice = () => {
    if (invoice) {
      router.push(`/clinic-admin/invoices/edit/${invoice.invoiceId}`);
    }
  };

  const handleDownloadPDF = async () => {
    if (!invoice) return;

    try {
      toast.info("Generating PDF", "Please wait while we generate your invoice PDF...");
      
      // Check if user is authenticated
      if (!accessToken) {
        toast.error("Authentication Error", "Please log in again to download the PDF.");
        return;
      }

      // Fetch PDF with authentication
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4379'}/api/invoices/${invoice.invoiceId}/pdf`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/pdf'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Get the PDF blob
      const pdfBlob = await response.blob();
      
      // Create blob URL and download
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `invoice-${invoice.invoiceNumber || invoice.invoiceId.slice(0, 8)}.pdf`);
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up blob URL
      URL.revokeObjectURL(blobUrl);
      
      toast.success("Download started", `Invoice ${invoice.invoiceNumber} PDF download has started.`);
    } catch (error) {
      console.error('PDF download error:', error);
      toast.error("Error", "Failed to download invoice PDF. Please try again.");
    }
  };

  const handlePrintInvoice = async () => {
    if (!invoice) return;

    try {
      toast.info("Preparing to print", "Generating PDF for printing...");
      
      // Check if user is authenticated
      if (!accessToken) {
        toast.error("Authentication Error", "Please log in again to print the PDF.");
        return;
      }

      // Fetch PDF with authentication
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4379'}/api/invoices/${invoice.invoiceId}/pdf`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/pdf'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Get the PDF blob
      const pdfBlob = await response.blob();
      
      // Create blob URL and open in new window for printing
      const blobUrl = URL.createObjectURL(pdfBlob);
      const printWindow = window.open(blobUrl, '_blank');
      
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
          // Clean up blob URL after a delay to ensure printing works
          setTimeout(() => {
            URL.revokeObjectURL(blobUrl);
          }, 1000);
        };
        toast.success("Print ready", `Invoice ${invoice.invoiceNumber} is ready for printing.`);
      } else {
        // Clean up blob URL if window fails to open
        URL.revokeObjectURL(blobUrl);
        throw new Error('Unable to open print window. Please check your popup blocker settings.');
      }
    } catch (error) {
      console.error('PDF print error:', error);
      toast.error("Error", "Failed to prepare invoice for printing. Please try again.");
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
    return (
      dueDate < today &&
      invoice.status !== "paid" &&
      invoice.status !== "cancelled"
    );
  };

  if (isLoadingInvoice) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">
            Loading invoice...
          </p>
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
    <div className="h-full bg-gray-50 print:bg-white">
      <div className="flex-1 space-y-6 p-4 md:p-6 max-w-7xl mx-auto print:p-4">
        {/* Modern Header - Hidden in print */}
        <div className="print:hidden">
          <ModernPageHeader
            title={`📄 Invoice ${invoice.invoiceNumber}`}
            description="Professional invoice preview with comprehensive billing details and payment tracking"
            icon={FileText}
            variant="primary"
            actions={
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  onClick={() => router.push("/clinic-admin/invoices")}
                  className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Invoices
                </Button>
                <Button
                  variant="outline"
                  onClick={handleEditInvoice}
                  className="h-11 px-6 border-2 border-emerald-300 hover:border-emerald-400 bg-white hover:bg-emerald-50 text-emerald-700 hover:text-emerald-800 transition-all duration-200"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Invoice
                </Button>
                <Button
                  onClick={handleSendInvoiceEmail}
                  disabled={isSendingEmail}
                  className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50"
                >
                  {isSendingEmail ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send via Email
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleDownloadPDF}
                  className="h-11 px-6 border-2 border-green-300 hover:border-green-400 bg-white hover:bg-green-50 text-green-700 hover:text-green-800 transition-all duration-200"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>
                <Button
                  variant="outline"
                  onClick={handlePrintInvoice}
                  className="h-11 px-6 border-2 border-purple-300 hover:border-purple-400 bg-white hover:bg-purple-50 text-purple-700 hover:text-purple-800 transition-all duration-200"
                >
                  <Printer className="h-4 w-4 mr-2" />
                  Print PDF
                </Button>
              </div>
            }
          />
        </div>

        {/* Modern Invoice Content */}
        <div className="space-y-6">
          {/* Modern Invoice Header */}
          <ModernSectionCard
            title="📄 Invoice Header"
            description="Professional invoice document with comprehensive billing information and clinic branding"
            icon={Receipt}
            variant="primary"
          >
            <div className="p-8">
              <div className="flex justify-between items-start mb-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                      <Receipt className="h-8 w-8 text-white" />
                    </div>
                    <div>
                      <h1 className="text-4xl font-bold text-gray-900 mb-2">
                        INVOICE
                      </h1>
                      <div className="flex items-center space-x-4 text-muted-foreground">
                        <div className="flex items-center bg-blue-50 px-3 py-1 rounded-lg">
                          <Hash className="h-4 w-4 mr-2 text-blue-600" />
                          <span className="font-mono font-semibold text-blue-800">
                            {invoice.invoiceNumber}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                            getColorScheme(
                              getInvoiceStatusColor(invoice.status) as any
                            ).bg
                          } ${
                            getColorScheme(
                              getInvoiceStatusColor(invoice.status) as any
                            ).text
                          } ${
                            getColorScheme(
                              getInvoiceStatusColor(invoice.status) as any
                            ).border
                          }`}
                        >
                          <div
                            className={`w-2 h-2 rounded-full mr-2 ${getColorScheme(
                              getInvoiceStatusColor(invoice.status) as any
                            )
                              .bg.replace("bg-", "bg-")
                              .replace("-50", "-500")}`}
                          ></div>
                          {invoice.status.toUpperCase()}
                        </span>
                        {isOverdue(invoice) && (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            OVERDUE
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-right bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
                  <div className="flex items-center justify-end gap-3 mb-2">
                    <Building className="h-6 w-6 text-blue-600" />
                    <h2 className="text-2xl font-bold text-blue-900">
                      Your Clinic
                    </h2>
                  </div>
                  <p className="text-blue-700 font-medium">
                    🏥 Healthcare Services
                  </p>
                  <p className="text-sm text-blue-600 mt-2">
                    Professional Medical Care
                  </p>
                </div>
              </div>

              {/* Modern Invoice Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Bill To Section */}
                <div className="bg-gradient-to-br from-emerald-50 to-green-50 p-6 rounded-xl border border-emerald-200">
                  <h3 className="font-bold text-emerald-900 mb-4 flex items-center">
                    <User className="h-5 w-5 mr-2 text-emerald-600" />
                    👤 Bill To
                  </h3>
                  <div className="space-y-3">
                    <div className="bg-white p-3 rounded-lg border border-emerald-100">
                      <p className="font-bold text-emerald-800 text-lg">
                        {invoice.patientName}
                      </p>
                      <p className="text-sm text-emerald-600 font-medium">
                        Patient
                      </p>
                    </div>
                  </div>
                </div>

                {/* Invoice Details Section */}
                <div className="bg-gradient-to-br from-amber-50 to-yellow-50 p-6 rounded-xl border border-amber-200">
                  <h3 className="font-bold text-amber-900 mb-4 flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-amber-600" />
                    📅 Invoice Details
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div className="bg-white p-3 rounded-lg border border-amber-100">
                      <div className="flex justify-between items-center">
                        <span className="text-amber-700 font-medium">
                          Issue Date:
                        </span>
                        <span className="font-semibold text-amber-800">
                          {formatDate(invoice.issueDate)}
                        </span>
                      </div>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-amber-100">
                      <div className="flex justify-between items-center">
                        <span className="text-amber-700 font-medium">
                          Due Date:
                        </span>
                        <span
                          className={`font-semibold ${
                            isOverdue(invoice)
                              ? "text-red-600"
                              : "text-amber-800"
                          }`}
                        >
                          {formatDate(invoice.dueDate)}
                          {isOverdue(invoice) && (
                            <span className="ml-1">⚠️</span>
                          )}
                        </span>
                      </div>
                    </div>
                    {invoice.sentDate && (
                      <div className="bg-white p-3 rounded-lg border border-amber-100">
                        <div className="flex justify-between items-center">
                          <span className="text-amber-700 font-medium">
                            Sent Date:
                          </span>
                          <span className="font-semibold text-amber-800">
                            {formatDate(invoice.sentDate)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Amount Summary Section */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
                  <h3 className="font-bold text-blue-900 mb-4 flex items-center">
                    <DollarSign className="h-5 w-5 mr-2 text-blue-600" />
                    💰 Amount Summary
                  </h3>
                  <div className="space-y-3">
                    <div className="bg-white p-3 rounded-lg border border-blue-100">
                      <div className="flex justify-between items-center">
                        <span className="text-blue-700 font-medium">
                          Subtotal:
                        </span>
                        <span className="font-semibold text-blue-800">
                          {formatCurrency(invoice.subtotal)}
                        </span>
                      </div>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-blue-100">
                      <div className="flex justify-between items-center">
                        <span className="text-blue-700 font-medium">Tax:</span>
                        <span className="font-semibold text-blue-800">
                          {formatCurrency(invoice.taxAmount)}
                        </span>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-lg text-white">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-lg">Total:</span>
                        <span className="font-bold text-2xl">
                          {formatCurrency(invoice.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ModernSectionCard>

          {/* Modern Invoice Items */}
          <ModernSectionCard
            title="🛍️ Items & Services"
            description="Detailed breakdown of services provided, quantities, rates, and comprehensive billing calculations"
            icon={FileText}
            variant="success"
          >
            <div className="p-6">
              {/* Modern Table with Enhanced Styling */}
              <div className="overflow-x-auto bg-white rounded-lg border border-gray-200 shadow-sm">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gradient-to-r from-gray-50 to-gray-100">
                      <TableHead className="font-bold text-gray-800 py-4 px-6">
                        📝 Description
                      </TableHead>
                      <TableHead className="w-20 font-bold text-gray-800 py-4 px-6 text-center">
                        📊 Qty
                      </TableHead>
                      <TableHead className="w-24 font-bold text-gray-800 py-4 px-6 text-center">
                        💵 Unit Price
                      </TableHead>
                      <TableHead className="w-24 font-bold text-gray-800 py-4 px-6 text-right">
                        💰 Amount
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoice.items.map((item, index) => (
                      <TableRow
                        key={index}
                        className="hover:bg-blue-50 transition-colors duration-200 border-b border-gray-100"
                      >
                        <TableCell className="font-semibold text-gray-900 py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            {item.description}
                          </div>
                        </TableCell>
                        <TableCell className="py-4 px-6 text-center">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                            {item.quantity}
                          </span>
                        </TableCell>
                        <TableCell className="py-4 px-6 text-center font-semibold text-gray-800">
                          {formatCurrency(item.unitPrice)}
                        </TableCell>
                        <TableCell className="text-right font-bold text-gray-900 py-4 px-6">
                          <span className="bg-green-100 text-green-800 px-3 py-1 rounded-lg">
                            {formatCurrency(item.quantity * item.unitPrice)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Modern Invoice Totals */}
              <div className="flex justify-end mt-8">
                <div className="w-80 bg-gradient-to-br from-gray-50 to-gray-100 p-6 rounded-xl border border-gray-200 shadow-sm">
                  <h4 className="font-bold text-gray-900 mb-4 flex items-center">
                    <DollarSign className="h-5 w-5 mr-2 text-green-600" />
                    💳 Invoice Summary
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-2 px-3 bg-white rounded-lg">
                      <span className="text-gray-600 font-medium">
                        Subtotal:
                      </span>
                      <span className="font-semibold text-gray-800">
                        {formatCurrency(invoice.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2 px-3 bg-white rounded-lg">
                      <span className="text-gray-600 font-medium">
                        {invoice.taxName} ({(invoice.taxRate * 100).toFixed(1)}
                        %):
                      </span>
                      <span className="font-semibold text-gray-800">
                        {formatCurrency(invoice.taxAmount)}
                      </span>
                    </div>
                    <div className="bg-gradient-to-r from-green-500 to-green-600 p-4 rounded-lg text-white">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xl">💰 Total:</span>
                        <span className="font-bold text-2xl">
                          {formatCurrency(invoice.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ModernSectionCard>

          {/* Modern Notes Section */}
          {invoice.notes && (
            <ModernSectionCard
              title="📝 Additional Notes"
              description="Special instructions, payment terms, and additional information related to this invoice"
              icon={FileText}
              variant="info"
            >
              <div className="p-6">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                      <FileText className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-blue-900 mb-2">
                        💬 Invoice Notes
                      </h4>
                      <p className="text-blue-800 whitespace-pre-wrap leading-relaxed font-medium">
                        {invoice.notes}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </ModernSectionCard>
          )}

          {/* Modern Thank You Section - Print Only */}
          <div className="hidden print:block">
            <ModernSectionCard
              title="Thank You"
              description="We appreciate your business and trust in our healthcare services"
              icon={Building}
              variant="success"
            >
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Building className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-emerald-900 mb-2">
                  🙏 Thank You for Your Business!
                </h3>
                <p className="text-emerald-700 mb-4">
                  We appreciate your trust in our healthcare services and prompt
                  payment of this invoice.
                </p>
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 inline-block">
                  <p className="text-sm text-emerald-800 font-medium">
                    📅 Invoice generated on {new Date().toLocaleDateString()}
                  </p>
                  <p className="text-xs text-emerald-600 mt-1">
                    For questions, please contact our billing department
                  </p>
                </div>
              </div>
            </ModernSectionCard>
          </div>
        </div>
      </div>
    </div>
  );
}
