"use client";

import React, { useState } from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectUserClinic } from "@/store/slices/authSlice";
import {
  useGetInvoicesQuery,
  useSendInvoiceMutation,
  useDeleteInvoiceMutation,
  useSendInvoiceEmailMutation,
  type Invoice,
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
  ModernStatsCard,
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FileText,
  Search,
  Plus,
  Eye,
  Edit,
  Send,
  Printer,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  MoreHorizontal,
  Download,
  Mail,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/useToast";
import { getInvoiceStatusColor } from "./invoice-utils";

const ITEMS_PER_PAGE = 10;

type SortField = "overdue" | "createdAt" | "totalAmount" | "patientName";
type SortOrder = "asc" | "desc";

export default function InvoicesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const clinicId = useAppSelector(selectUserClinic);

  // State for filters, sorting, and pagination
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("overdue");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [currentPage, setCurrentPage] = useState(1);

  // State for modals and dialogs
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  // Mutations and data fetching - moved before conditional return
  const [sendInvoice, { isLoading: isSending }] = useSendInvoiceMutation();
  const [sendInvoiceEmail, { isLoading: isSendingEmail }] = useSendInvoiceEmailMutation();
  const [deleteInvoice, { isLoading: isDeleting }] = useDeleteInvoiceMutation();

  // Fetch data - moved before conditional return
  const {
    data: invoicesData,
    isLoading,
    error,
  } = useGetInvoicesQuery(
    {
      clinicId,
      search: search || undefined,
      sortBy,
      sortOrder,
      limit: ITEMS_PER_PAGE,
      page: currentPage,
    },
    { skip: !clinicId }
  );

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
            You don&apos;t have permission to access invoice management.
          </p>
        </div>
      </div>
    );
  }

  // Process data
  const invoices = invoicesData?.invoices || [];
  const pagination = invoicesData?.pagination;

  // Helper functions
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const isOverdue = (invoice: Invoice) => {
    const dueDate = new Date(invoice.dueDate);
    const today = new Date();
    return (
      dueDate < today &&
      invoice.status !== "paid" &&
      invoice.status !== "cancelled"
    );
  };

  const getInvoiceStats = () => {
    const totalInvoices = invoices.length;
    const pendingInvoices = invoices.filter(
      (inv) => inv.status === "pending"
    ).length;
    const overdueInvoices = invoices.filter((inv) => isOverdue(inv)).length;
    const totalAmount = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const paidAmount = invoices
      .filter((inv) => inv.status === "paid")
      .reduce((sum, inv) => sum + inv.total, 0);

    return {
      totalInvoices,
      pendingInvoices,
      overdueInvoices,
      totalAmount,
      paidAmount,
    };
  };

  const stats = getInvoiceStats();

  // Event handlers
  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setCurrentPage(1);
  };

  const getSortIcon = (field: SortField) => {
    if (sortBy !== field) {
      return <ArrowUpDown className="h-4 w-4" />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="h-4 w-4" />
    ) : (
      <ArrowDown className="h-4 w-4" />
    );
  };

  const handleViewInvoice = (invoice: Invoice) => {
    router.push(`/clinic-admin/invoices/view/${invoice.invoiceId}`);
  };

  const handleEditInvoice = (invoice: Invoice) => {
    router.push(`/clinic-admin/invoices/edit/${invoice.invoiceId}`);
  };

  const handleSendInvoice = async (invoice: Invoice) => {
    try {
      await sendInvoice(invoice.invoiceId).unwrap();
      toast.success(
        `Invoice ${invoice.invoiceNumber} has been sent successfully.`
      );
    } catch (error) {
      toast.error("Failed to send invoice. Please try again.");
    }
  };

  const handlePrintInvoice = (invoice: Invoice) => {
    // Trigger PDF download
    const pdfUrl = `/api/invoices/${invoice.invoiceId}/pdf`;
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = `invoice-${invoice.invoiceNumber || invoice.invoiceId.slice(0, 8)}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Downloading invoice PDF...`);
  };

  const handleSendInvoiceViaEmail = async (invoice: Invoice) => {
    try {
      await sendInvoiceEmail({ 
        invoiceId: invoice.invoiceId 
      }).unwrap();
      toast.success(
        `Invoice ${invoice.invoiceNumber} has been sent via email successfully.`
      );
    } catch (error) {
      toast.error("Failed to send invoice via email. Please try again.");
    }
  };

  const handleDeleteInvoice = (invoice: Invoice) => {
    setInvoiceToDelete(invoice);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!invoiceToDelete) return;

    try {
      await deleteInvoice(invoiceToDelete.invoiceId).unwrap();
      toast.success("The invoice has been successfully deleted.");
      setDeleteDialogOpen(false);
      setInvoiceToDelete(null);
    } catch (error) {
      toast.error("Failed to delete invoice. Please try again.");
    }
  };

  const handleAddInvoice = () => {
    router.push("/clinic-admin/invoices/add");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">
            Loading invoices...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Error loading invoices
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Please try refreshing the page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Modern Header with Stats */}
      <ModernPageHeader
        title="Invoice Management"
        description="Create, track, and manage patient invoices with comprehensive billing and payment tracking"
        icon={FileText}
        variant="primary"
        breadcrumb={[{ label: "Invoice Management" }]}
        stats={[
          {
            label: "Total Invoices",
            value: stats.totalInvoices.toString(),
            icon: FileText,
            color: "blue",
          },
          {
            label: "Pending",
            value: stats.pendingInvoices.toString(),
            icon: ArrowUpDown,
            color: "yellow",
          },
          {
            label: "Overdue",
            value: stats.overdueInvoices.toString(),
            icon: ArrowDown,
            color: "red",
          },
          {
            label: "Total Revenue",
            value: formatCurrency(stats.totalAmount),
            icon: ArrowUp,
            color: "green",
          },
        ]}
        actions={
          <Button
            onClick={handleAddInvoice}
            className="h-11 px-6 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Invoice
          </Button>
        }
      />

      {/* Modern Invoices Table */}
      <ModernSectionCard
        title="Invoices"
        description="Manage patient invoices with comprehensive billing tracking and payment status monitoring"
        icon={FileText}
        variant="primary"
        actions={
          <span className="text-sm font-medium text-gray-600">
            {invoicesData?.count || 0} invoices found
          </span>
        }
      >
        <div className="flex flex-col md:flex-row gap-4">
          {/* Modern Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search invoices by number, patient name, or amount..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10 h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
              />
            </div>
          </div>

          {/* Modern Sort Options */}
          <div className="w-full md:w-64">
            <Select
              value={`${sortBy}-${sortOrder}`}
              onValueChange={(value) => {
                const [field, order] = value.split("-") as [
                  SortField,
                  SortOrder
                ];
                setSortBy(field);
                setSortOrder(order);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                <SelectValue placeholder="Sort by..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt-desc">📅 Newest First</SelectItem>
                <SelectItem value="createdAt-asc">📅 Oldest First</SelectItem>
                <SelectItem value="amount-desc">💰 Highest Amount</SelectItem>
                <SelectItem value="amount-asc">💰 Lowest Amount</SelectItem>
                <SelectItem value="patientName-asc">👤 Patient A-Z</SelectItem>
                <SelectItem value="patientName-desc">👤 Patient Z-A</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="p-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("createdAt")}
                      className="h-auto p-0 font-semibold hover:text-blue-600 transition-colors"
                    >
                      Invoice
                      {getSortIcon("createdAt")}
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("patientName")}
                      className="h-auto p-0 font-semibold hover:text-blue-600 transition-colors"
                    >
                      Patient
                      {getSortIcon("patientName")}
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("amount")}
                      className="h-auto p-0 font-semibold hover:text-blue-600 transition-colors"
                    >
                      Amount
                      {getSortIcon("amount")}
                    </Button>
                  </TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                        <FileText className="h-8 w-8 text-gray-500" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        No invoices found
                      </h3>
                      <p className="text-sm text-gray-600 mb-6">
                        {search
                          ? "Try adjusting your search terms to find the invoices you're looking for."
                          : "Get started by creating your first invoice for a patient."}
                      </p>
                      {!search && (
                        <Button
                          onClick={handleAddInvoice}
                          className="h-11 px-6 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Create First Invoice
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((invoice) => (
                    <TableRow
                      key={invoice.invoiceId}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900">
                            {invoice.invoiceNumber}
                          </span>
                          <span className="text-sm text-gray-500">
                            {formatDate(invoice.issueDate)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium text-gray-900">
                          {invoice.patientName}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900">
                            {formatCurrency(invoice.total)}
                          </span>
                          <span className="text-sm text-gray-500">
                            Tax: {formatCurrency(invoice.taxAmount)} (
                            {invoice.taxName})
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span
                            className={`font-medium ${
                              isOverdue(invoice)
                                ? "text-red-600"
                                : "text-gray-900"
                            }`}
                          >
                            {formatDate(invoice.dueDate)}
                          </span>
                          {isOverdue(invoice) && (
                            <span className="inline-flex items-center text-xs text-red-600 font-medium">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Overdue
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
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
                          {invoice.status.charAt(0).toUpperCase() +
                            invoice.status.slice(1)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              variant="ghost" 
                              className="h-10 w-10 p-0 hover:bg-gray-100 rounded-lg transition-colors duration-200"
                            >
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-5 w-5 text-gray-500" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel className="font-semibold text-gray-900">Invoice Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                              onClick={() => handleViewInvoice(invoice)}
                              className="hover:bg-blue-50 hover:text-blue-900 transition-colors cursor-pointer"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleEditInvoice(invoice)}
                              className="hover:bg-emerald-50 hover:text-emerald-900 transition-colors cursor-pointer"
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Invoice
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handlePrintInvoice(invoice)}
                              className="hover:bg-gray-50 hover:text-gray-900 transition-colors cursor-pointer"
                            >
                              <Download className="mr-2 h-4 w-4" />
                              Download PDF
                            </DropdownMenuItem>
                            {invoice.status === "pending" && (
                              <DropdownMenuItem
                                onClick={() => handleSendInvoice(invoice)}
                                disabled={isSending}
                                className="hover:bg-purple-50 hover:text-purple-900 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <Send className="mr-2 h-4 w-4" />
                                Mark as Sent
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => handleSendInvoiceViaEmail(invoice)}
                              disabled={isSendingEmail}
                              className="hover:bg-blue-50 hover:text-blue-900 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Mail className="mr-2 h-4 w-4" />
                              Send via Email
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDeleteInvoice(invoice)}
                              className="text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Modern Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
              <div className="text-sm font-medium text-gray-600">
                Showing {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} to {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} invoices
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(pagination.currentPage - 1)}
                  disabled={!pagination.hasPreviousPage}
                  className="h-9 px-4 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                
                {/* Page numbers */}
                <div className="flex items-center space-x-1">
                  {[...Array(Math.min(5, pagination.totalPages))].map((_, index) => {
                    const pageNumber = Math.max(1, pagination.currentPage - 2) + index;
                    if (pageNumber > pagination.totalPages) return null;
                    
                    return (
                      <Button
                        key={pageNumber}
                        variant={pageNumber === pagination.currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(pageNumber)}
                        className={`h-9 w-9 p-0 ${
                          pageNumber === pagination.currentPage 
                            ? "bg-blue-600 text-white border-blue-600" 
                            : "border-2 border-gray-300 hover:border-gray-400"
                        }`}
                      >
                        {pageNumber}
                      </Button>
                    );
                  })}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(pagination.currentPage + 1)}
                  disabled={!pagination.hasNextPage}
                  className="h-9 px-4 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </ModernSectionCard>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Invoice</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete invoice &quot;
              {invoiceToDelete?.invoiceNumber}&quot;? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
