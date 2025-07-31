"use client";

import React, { useState } from "react";
import { useAppSelector } from "@/hooks/redux";
import { selectUserRole, selectUserClinic } from "@/store/slices/authSlice";
import {
  useGetPaymentsQuery,
  useGetPaymentTypesQuery,
  useDeletePaymentMutation,
  type Payment,
  type PaymentType,
} from "@/store/api/paymentsApi";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Search,
  Filter,
  Plus,
  Eye,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  DollarSign,
  Calendar,
  FileText,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/useToast";

const ITEMS_PER_PAGE = 10;

type SortField = "createdAt" | "amount" | "patientName";
type SortOrder = "asc" | "desc";

export default function PaymentsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const clinicId = useAppSelector(selectUserClinic);

  // State for filters, sorting, and pagination
  const [search, setSearch] = useState("");
  const [paymentTypeFilter, setPaymentTypeFilter] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [currentPage, setCurrentPage] = useState(1);

  // State for modals and dialogs
  const [viewSidebarOpen, setViewSidebarOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState<Payment | null>(null);

  // Mutations and data fetching - moved before conditional return
  const [deletePayment, { isLoading: isDeleting }] = useDeletePaymentMutation();

  // Calculate pagination offset
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  // Fetch data - moved before conditional return
  const { data: paymentTypesData } = useGetPaymentTypesQuery();
  const {
    data: paymentsData,
    isLoading,
    error,
  } = useGetPaymentsQuery(
    {
      clinicId: clinicId || "",
      search: search || undefined,
      paymentType: paymentTypeFilter || undefined,
      sortBy,
      sortOrder,
      limit: ITEMS_PER_PAGE,
      offset,
    },
    { skip: !clinicId }
  );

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
            You don&apos;t have permission to access payment management.
          </p>
        </div>
      </div>
    );
  }

  // Process data
  const paymentTypes = paymentTypesData?.paymentTypes || [];
  const payments = paymentsData?.payments || [];
  const totalPages = Math.ceil((paymentsData?.count || 0) / ITEMS_PER_PAGE);
  const hasMore = paymentsData?.hasMore || false;

  // Helper functions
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

  const getPaymentTypeLabel = (paymentTypeValue: string) => {
    const paymentType = paymentTypes.find(
      (pt) => pt.value === paymentTypeValue
    );
    return paymentType?.label || paymentTypeValue;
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

  // Event handlers
  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handlePaymentTypeFilter = (value: string) => {
    setPaymentTypeFilter(value === "all" ? "" : value);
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

  const handleViewPayment = (payment: Payment) => {
    setSelectedPayment(payment);
    setViewSidebarOpen(true);
  };

  const handleEditPayment = (payment: Payment) => {
    router.push(`/clinic-admin/payments/edit/${payment.paymentId}`);
  };

  const handleDeletePayment = (payment: Payment) => {
    setPaymentToDelete(payment);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!paymentToDelete) return;

    try {
      await deletePayment(paymentToDelete.paymentId).unwrap();
      toast.success("The payment has been successfully deleted.");
      setDeleteDialogOpen(false);
      setPaymentToDelete(null);
    } catch (error) {
      toast.error("Failed to delete payment. Please try again.");
    }
  };

  const handleAddPayment = () => {
    router.push("/clinic-admin/payments/add");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">
            Loading payments...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <CreditCard className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Error loading payments
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Please try refreshing the page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Payment Management
          </h1>
          <p className="text-muted-foreground">
            Track and manage patient payments
          </p>
        </div>
        <Button onClick={handleAddPayment}>
          <Plus className="h-4 w-4 mr-2" />
          Record Payment
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Search & Filters</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search payments by patient name or payment ID..."
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>

            {/* Payment Type Filter */}
            <div className="w-full md:w-48">
              <Select
                value={paymentTypeFilter || "all"}
                onValueChange={handlePaymentTypeFilter}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Payment Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Payment Types</SelectItem>
                  {paymentTypes.map((paymentType) => (
                    <SelectItem
                      key={paymentType.value}
                      value={paymentType.value}
                    >
                      {paymentType.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sort Options */}
            <div className="w-full md:w-48">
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
                <SelectTrigger>
                  <SelectValue placeholder="Sort by..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt-desc">Newest First</SelectItem>
                  <SelectItem value="createdAt-asc">Oldest First</SelectItem>
                  <SelectItem value="amount-desc">Highest Amount</SelectItem>
                  <SelectItem value="amount-asc">Lowest Amount</SelectItem>
                  <SelectItem value="patientName-asc">Patient A-Z</SelectItem>
                  <SelectItem value="patientName-desc">Patient Z-A</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payments</CardTitle>
          <CardDescription>
            {paymentsData?.count || 0} payment(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("patientName")}
                      className="h-auto p-0 font-semibold"
                    >
                      Patient
                      {getSortIcon("patientName")}
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("amount")}
                      className="h-auto p-0 font-semibold"
                    >
                      Amount
                      {getSortIcon("amount")}
                    </Button>
                  </TableHead>
                  <TableHead>Payment Type</TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("createdAt")}
                      className="h-auto p-0 font-semibold"
                    >
                      Date
                      {getSortIcon("createdAt")}
                    </Button>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <CreditCard className="mx-auto h-8 w-8 text-muted-foreground" />
                      <p className="mt-2 text-sm text-muted-foreground">
                        No payments found
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((payment) => (
                    <TableRow key={payment.paymentId}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {payment.patientName}
                          </span>
                          {payment.description && (
                            <span className="text-sm text-muted-foreground">
                              {payment.description.slice(0, 30)}
                              {payment.description.length > 30 ? "..." : ""}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold">
                            {formatCurrency(payment.totalAmount)}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            Base: {formatCurrency(payment.amount)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Tax: {formatCurrency(payment.taxAmount)} (
                            {payment.taxName})
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span>{getPaymentTypeLabel(payment.paymentType)}</span>
                        {payment.referenceNumber && (
                          <div className="text-xs text-muted-foreground">
                            Ref: {payment.referenceNumber}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <span>{formatDate(payment.paymentDate)}</span>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(payment.status)}>
                          {payment.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewPayment(payment)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditPayment(payment)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeletePayment(payment)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                  }
                  disabled={currentPage === totalPages || !hasMore}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Payment Sidebar */}
      <Sheet open={viewSidebarOpen} onOpenChange={setViewSidebarOpen}>
        <SheetContent
          side="right"
          className="w-96 overflow-y-auto custom-scrollbar"
        >
          <SheetHeader>
            <SheetTitle>Payment Details</SheetTitle>
            <SheetDescription>
              View detailed information about this payment
            </SheetDescription>
          </SheetHeader>

          {selectedPayment && (
            <div className="mt-6 space-y-6">
              {/* Payment Status */}
              <div className="text-center">
                <Badge
                  className={getStatusColor(selectedPayment.status)}
                  variant="outline"
                >
                  {selectedPayment.status.toUpperCase()}
                </Badge>
              </div>

              {/* Amount Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-lg">
                    <DollarSign className="h-5 w-5 mr-2" />
                    Payment Amount
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Base Amount:
                      </span>
                      <span className="font-medium">
                        {formatCurrency(selectedPayment.amount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Tax ({selectedPayment.taxName}):
                      </span>
                      <span className="font-medium">
                        {formatCurrency(selectedPayment.taxAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between text-lg font-semibold border-t pt-2">
                      <span>Total Amount:</span>
                      <span>{formatCurrency(selectedPayment.totalAmount)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Details */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-lg">
                    {selectedPayment.patientName}
                  </h3>
                  <p className="text-muted-foreground">Patient</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Payment Type
                    </h4>
                    <p className="text-sm">
                      {getPaymentTypeLabel(selectedPayment.paymentType)}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Country
                    </h4>
                    <p className="text-sm">{selectedPayment.country}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Payment Date
                    </h4>
                    <p className="text-sm">
                      {formatDate(selectedPayment.paymentDate)}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Tax Rate
                    </h4>
                    <p className="text-sm">
                      {(selectedPayment.taxRate * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>

                {selectedPayment.referenceNumber && (
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Reference Number
                    </h4>
                    <p className="text-sm font-mono">
                      {selectedPayment.referenceNumber}
                    </p>
                  </div>
                )}

                {selectedPayment.description && (
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Description
                    </h4>
                    <p className="text-sm">{selectedPayment.description}</p>
                  </div>
                )}

                {selectedPayment.invoiceId && (
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Related Invoice
                    </h4>
                    <p className="text-sm font-mono">
                      {selectedPayment.invoiceId}
                    </p>
                  </div>
                )}

                {selectedPayment.notes && (
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      Notes
                    </h4>
                    <p className="text-sm">{selectedPayment.notes}</p>
                  </div>
                )}
              </div>

              {/* Timestamps */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-sm">
                    <Calendar className="h-4 w-4 mr-2" />
                    Record Details
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Created:</span>
                      <span>{formatDateTime(selectedPayment.createdAt)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Last Updated:
                      </span>
                      <span>{formatDateTime(selectedPayment.updatedAt)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Payment ID:</span>
                      <span className="text-xs font-mono">
                        {selectedPayment.paymentId}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Payment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this payment for &quot;
              {paymentToDelete?.patientName}&quot;? This action cannot be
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
