"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectAccessToken } from "@/store/slices/authSlice";
import { useTranslation } from "@/hooks/useTranslation";
import {
  useGetInvoiceQuery,
  useSendInvoiceMutation,
  useGenerateInvoicePDFQuery,
  useSendInvoiceEmailMutation,
} from "@/store/api/invoicesApi";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  FileText,
  ArrowLeft,
  Edit,
  Send,
  Printer,
  Download,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/useToast";

interface ViewInvoicePageProps {
  params: {
    invoiceId: string;
  };
}

export default function ViewInvoicePage({ params }: ViewInvoicePageProps) {
  const router = useRouter();
  const { t } = useTranslation();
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
            {t('INVOICES.ACCESS_DENIED')}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('INVOICES.NO_PERMISSION_VIEW')}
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
        toast.error(t('COMMON.ERROR'), t('INVOICES.EMAIL_REQUIRED'));
        return;
      }

      await sendInvoiceEmail({
        invoiceId: invoice.invoiceId,
        recipientEmail: patientEmail,
        subject: `Invoice ${invoice.invoiceNumber} from ${clinicName}`,
        message: `Dear ${patientName},\n\nPlease find attached your invoice for recent medical services.\n\nThank you for choosing our medical services.`
      }).unwrap();
      
      toast.success(
        t('COMMON.INVOICE_EMAILED'),
        t('INVOICES.EMAIL_SENT_SUCCESS', { invoiceNumber: invoice.invoiceNumber, email: patientEmail })
      );
    } catch (error) {
      console.error('Email send error:', error);
      toast.error(t('COMMON.ERROR'), t('INVOICES.EMAIL_SEND_FAILED'));
    }
  };

  const handleSendInvoice = async () => {
    if (!invoice) return;

    try {
      await sendInvoice(invoice.invoiceId).unwrap();
      toast.success(
        t('COMMON.INVOICE_SENT'),
        t('INVOICES.SENT_SUCCESS', { invoiceNumber: invoice.invoiceNumber })
      );
    } catch (error) {
      toast.error(t('COMMON.ERROR'), t('INVOICES.SEND_FAILED'));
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
      toast.info(t('COMMON.GENERATING_PDF'), t('COMMON.PLEASE_WAIT_PDF'));
      
      // Check if user is authenticated
      if (!accessToken) {
        toast.error(t('AUTH.AUTHENTICATION_ERROR'), t('AUTH.PLEASE_LOG_IN'));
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
      
      toast.success(t('COMMON.DOWNLOAD_STARTED'), t('INVOICES.PDF_DOWNLOAD_SUCCESS', { invoiceNumber: invoice.invoiceNumber }));
    } catch (error) {
      console.error('PDF download error:', error);
      toast.error(t('COMMON.ERROR'), t('INVOICES.PDF_DOWNLOAD_FAILED'));
    }
  };

  const handlePrintInvoice = async () => {
    if (!invoice) return;

    try {
      toast.info(t('COMMON.PREPARING_TO_PRINT'), t('COMMON.GENERATING_PDF_PRINT'));
      
      // Check if user is authenticated
      if (!accessToken) {
        toast.error(t('AUTH.AUTHENTICATION_ERROR'), t('AUTH.PLEASE_LOG_IN'));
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
        toast.success(t('COMMON.PRINT_READY'), t('INVOICES.PDF_PRINT_SUCCESS', { invoiceNumber: invoice.invoiceNumber }));
      } else {
        // Clean up blob URL if window fails to open
        URL.revokeObjectURL(blobUrl);
        throw new Error(t('INVOICES.POPUP_BLOCKED'));
      }
    } catch (error) {
      console.error('PDF print error:', error);
      toast.error(t('COMMON.ERROR'), t('INVOICES.PDF_PRINT_FAILED'));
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
            {t('INVOICES.LOADING_INVOICE')}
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
            {t('INVOICES.INVOICE_NOT_FOUND')}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('INVOICES.INVOICE_NOT_EXIST')}
          </p>
          <Button
            className="mt-4"
            onClick={() => router.push("/clinic-admin/invoices")}
          >
            {t('COMMON.BACK_TO_INVOICES')}
          </Button>
        </div>
      </div>
    );
  }

  const invoice = invoiceData.invoice;

  return (
    <div className="h-full bg-white print:bg-white">
      <div className="flex-1 p-6 max-w-5xl mx-auto print:p-4">
        {/* Minimalist Header - Hidden in print */}
        <div className="print:hidden">
          <div className="flex items-start justify-between mb-8">
            {/* Left side - Title and info */}
            <div className="flex-1">
              <Button
                variant="ghost"
                onClick={() => router.push("/clinic-admin/invoices")}
                className="mb-4 px-0 text-gray-500 hover:text-gray-700 h-auto"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                {t('COMMON.BACK_TO_INVOICES')}
              </Button>
              
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold text-gray-900">
                  Invoice {invoice.invoiceNumber}
                </h1>
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                      invoice.status === "paid"
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : invoice.status === "overdue"
                        ? "bg-red-50 text-red-700 border border-red-200"
                        : invoice.status === "sent"
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "bg-gray-50 text-gray-700 border border-gray-200"
                    }`}
                  >
                    {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                  </span>
                  {isOverdue(invoice) && (
                    <span className="inline-flex items-center text-xs text-red-600">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      {t('INVOICES.OVERDUE')}
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            {/* Right side - Horizontal button stack */}
            <div className="flex items-center gap-3 ml-8">
              <Button
                onClick={handleSendInvoiceEmail}
                disabled={isSendingEmail}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isSendingEmail ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2" />
                    {t('COMMON.SENDING')}
                  </>
                ) : (
                  <>
                    <Send className="h-3 w-3 mr-2" />
                    {t('COMMON.SEND_EMAIL')}
                  </>
                )}
              </Button>
              
              <Button
                variant="outline"
                onClick={handleDownloadPDF}
                size="sm"
                className="border-gray-300 hover:border-gray-400 hover:bg-gray-50"
              >
                <Download className="h-3 w-3 mr-2" />
                {t('COMMON.DOWNLOAD')}
              </Button>
              
              <Button
                variant="outline"
                onClick={handlePrintInvoice}
                size="sm"
                className="border-gray-300 hover:border-gray-400 hover:bg-gray-50"
              >
                <Printer className="h-3 w-3 mr-2" />
                {t('COMMON.PRINT')}
              </Button>
              
              <Button
                variant="outline"
                onClick={handleEditInvoice}
                size="sm"
                className="border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-600"
              >
                <Edit className="h-3 w-3 mr-2" />
                {t('COMMON.EDIT')}
              </Button>
            </div>
          </div>
        </div>

        {/* Invoice Content */}
        <div className="space-y-8">
          {/* Invoice Header */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-4">{t('INVOICES.INVOICE_TITLE')}</h2>
                <div className="space-y-1">
                  <p className="text-sm text-gray-500">{t('INVOICES.INVOICE_NUMBER')}</p>
                  <p className="font-mono font-semibold text-gray-900">{invoice.invoiceNumber}</p>
                </div>
              </div>

              <div className="text-right">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">{t('INVOICES.YOUR_CLINIC')}</h3>
                <p className="text-gray-600">{t('INVOICES.HEALTHCARE_SERVICES')}</p>
                <p className="text-sm text-gray-500 mt-2">{t('INVOICES.PROFESSIONAL_MEDICAL_CARE')}</p>
              </div>
            </div>

            {/* Invoice Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Bill To */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">{t('INVOICES.BILL_TO')}</h4>
                <div className="space-y-1">
                  <p className="font-semibold text-gray-900">{invoice.patientName}</p>
                  <p className="text-sm text-gray-500">{t('COMMON.PATIENT')}</p>
                </div>
              </div>

              {/* Invoice Details */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">{t('INVOICES.INVOICE_DETAILS')}</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('INVOICES.ISSUE_DATE')}</span>
                    <span className="text-gray-900">{formatDate(invoice.issueDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('INVOICES.DUE_DATE')}</span>
                    <span className={`${isOverdue(invoice) ? "text-red-600 font-medium" : "text-gray-900"}`}>
                      {formatDate(invoice.dueDate)}
                    </span>
                  </div>
                  {invoice.sentDate && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">{t('INVOICES.SENT_DATE')}</span>
                      <span className="text-gray-900">{formatDate(invoice.sentDate)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Amount Summary */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">{t('INVOICES.SUMMARY')}</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('INVOICES.SUBTOTAL')}</span>
                    <span className="text-gray-900">{formatCurrency(invoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('INVOICES.TAX')}</span>
                    <span className="text-gray-900">{formatCurrency(invoice.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200">
                    <span className="font-semibold text-gray-900">{t('INVOICES.TOTAL')}</span>
                    <span className="font-semibold text-gray-900 text-lg">{formatCurrency(invoice.total)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Items & Services */}
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">{t('INVOICES.ITEMS_SERVICES')}</h3>
            </div>
            
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold text-gray-900 py-3 px-6">
                      {t('INVOICES.DESCRIPTION')}
                    </TableHead>
                    <TableHead className="w-20 font-semibold text-gray-900 py-3 px-6 text-center">
                      {t('INVOICES.QTY')}
                    </TableHead>
                    <TableHead className="w-24 font-semibold text-gray-900 py-3 px-6 text-right">
                      {t('INVOICES.UNIT_PRICE')}
                    </TableHead>
                    <TableHead className="w-24 font-semibold text-gray-900 py-3 px-6 text-right">
                      {t('INVOICES.AMOUNT')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.items.map((item, index) => (
                    <TableRow
                      key={index}
                      className="hover:bg-gray-50 transition-colors duration-150"
                    >
                      <TableCell className="py-4 px-6">
                        <span className="text-gray-900">{item.description}</span>
                      </TableCell>
                      <TableCell className="py-4 px-6 text-center">
                        <span className="text-gray-900">{item.quantity}</span>
                      </TableCell>
                      <TableCell className="py-4 px-6 text-right text-gray-900">
                        {formatCurrency(item.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-gray-900 py-4 px-6">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Invoice Totals */}
            <div className="flex justify-end p-6 border-t border-gray-200">
              <div className="w-80 space-y-3">
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600">{t('INVOICES.SUBTOTAL')}</span>
                  <span className="text-gray-900 font-medium">
                    {formatCurrency(invoice.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600">
                    {invoice.taxName} ({(invoice.taxRate * 100).toFixed(1)}%):
                  </span>
                  <span className="text-gray-900 font-medium">
                    {formatCurrency(invoice.taxAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                  <span className="font-semibold text-gray-900 text-lg">{t('INVOICES.TOTAL')}</span>
                  <span className="font-bold text-gray-900 text-xl">
                    {formatCurrency(invoice.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes Section */}
          {invoice.notes && (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('INVOICES.ADDITIONAL_NOTES')}</h3>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {invoice.notes}
                </p>
              </div>
            </div>
          )}

          {/* Thank You Section - Print Only */}
          <div className="hidden print:block">
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                {t('INVOICES.THANK_YOU')}
              </h3>
              <p className="text-gray-600 mb-6">
                {t('INVOICES.THANK_YOU_MESSAGE')}
              </p>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 inline-block">
                <p className="text-sm text-gray-700 font-medium">
                  {t('INVOICES.INVOICE_GENERATED', { date: new Date().toLocaleDateString() })}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {t('INVOICES.BILLING_QUESTIONS')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
