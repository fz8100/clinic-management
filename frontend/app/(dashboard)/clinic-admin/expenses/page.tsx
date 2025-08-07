"use client";

import React, { useState, useMemo } from "react";
import { useAppSelector } from "@/hooks/redux";
import { useTranslation } from "@/hooks/useTranslation";
import { selectUserRole, selectUserClinic } from "@/store/slices/authSlice";
import {
  useGetExpensesQuery,
  useGetExpenseCategoriesQuery,
  useDeleteExpenseMutation,
  type Expense,
  type ExpenseCategory,
} from "@/store/api/expensesApi";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
  Receipt,
  Search,
  Filter,
  Plus,
  Eye,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Package,
  DollarSign,
  Calendar,
  Building,
  FileText,
  BarChart3,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  MoreHorizontal,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/useToast";

const ITEMS_PER_PAGE = 10;

export default function ExpensesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useTranslation();
  const userRole = useAppSelector(selectUserRole);
  const clinicId = useAppSelector(selectUserClinic);

  // State for filters and pagination
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState<'date' | 'totalAmount' | 'vendor' | 'category'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // State for modals and dialogs
  const [viewSidebarOpen, setViewSidebarOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const [deleteExpense, { isLoading: isDeleting }] = useDeleteExpenseMutation();

  // No need to calculate offset - using page-based pagination

  // Fetch data
  const { data: categoriesData } = useGetExpenseCategoriesQuery();
  const { data: expensesData, isLoading, error } = useGetExpensesQuery(
    {
      clinicId: clinicId || '',
      search: search || undefined,
      category: categoryFilter || undefined,
      limit: ITEMS_PER_PAGE,
      page: currentPage,
      sortBy,
      sortOrder,
    },
    { skip: !clinicId }
  );

  // Access control
  if (userRole !== "clinic_admin" && userRole !== "super_admin") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Receipt className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to access expense management.
          </p>
        </div>
      </div>
    );
  }

  // Process data
  const categories = categoriesData?.categories || [];
  const expenses = expensesData?.expenses || [];
  const pagination = expensesData?.pagination;

  // Calculate expense stats
  const getExpenseStats = () => {
    const totalExpenses = expenses.length;
    const totalAmount = expenses.reduce((sum, expense) => sum + expense.totalAmount, 0);
    const productExpenses = expenses.filter(expense => expense.expenseType === 'product').length;
    const serviceExpenses = expenses.filter(expense => expense.expenseType === 'general').length;
    
    // Calculate average expense amount
    const averageAmount = totalExpenses > 0 ? totalAmount / totalExpenses : 0;
    
    return { 
      totalExpenses: pagination?.totalItems || 0, // Use totalItems for actual total across all pages
      totalAmount, 
      productExpenses, 
      serviceExpenses,
      averageAmount
    };
  };

  const stats = getExpenseStats();

  // Helper functions
  const getCategoryLabel = (categoryValue: string) => {
    const category = categories.find((c) => c.value === categoryValue);
    return category?.label || categoryValue;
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

  const getCategoryColor = (category: string) => {
    const colorMap: Record<string, string> = {
      office_supplies: "primary",
      medical_supplies: "success",
      equipment: "secondary",
      utilities: "warning",
      rent: "danger",
      insurance: "info",
      marketing: "warning",
      maintenance: "secondary",
      software: "info",
      training: "success",
      travel: "warning",
      meals: "neutral",
      other: "neutral",
    };
    
    const colorType = colorMap[category] || "neutral";
    const scheme = getColorScheme(colorType as any);
    
    return `inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${scheme.bg} ${scheme.text} ${scheme.border}`;
  };

  const getExpenseTypeIcon = (type: string) => {
    return type === 'product' ? Package : FileText;
  };

  const getExpenseTypeColor = (type: string) => {
    return type === 'product' ? 'text-blue-600' : 'text-gray-600';
  };

  // Event handlers
  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleCategoryFilter = (value: string) => {
    setCategoryFilter(value === "all" ? "" : value);
    setCurrentPage(1);
  };

  const handleSort = (column: 'date' | 'totalAmount' | 'vendor' | 'category') => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const handleViewExpense = (expense: Expense) => {
    setSelectedExpense(expense);
    setViewSidebarOpen(true);
  };

  const handleEditExpense = (expense: Expense) => {
    router.push(`/clinic-admin/expenses/edit/${expense.expenseId}`);
  };

  const handleDeleteExpense = (expense: Expense) => {
    setExpenseToDelete(expense);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;

    try {
      await deleteExpense(expenseToDelete.expenseId).unwrap();
      toast.success("Expense has been successfully deleted.");
      setDeleteDialogOpen(false);
      setExpenseToDelete(null);
    } catch (error) {
      toast.error("Failed to delete expense. Please try again.");
    }
  };

  const handleAddExpense = () => {
    router.push("/clinic-admin/expenses/add");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">Loading expenses...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Receipt className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Error loading expenses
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
        title="💰 Expense Management"
        description="Comprehensive expense tracking and financial management system for clinic operations"
        icon={Receipt}
        variant="primary"
        stats={[
          {
            label: "Total Expenses",
            value: stats.totalExpenses.toString(),
          },
          {
            label: "Total Amount",
            value: formatCurrency(stats.totalAmount),
          },
          {
            label: "Product Expenses",
            value: stats.productExpenses.toString(),
          },
          {
            label: "Average Amount",
            value: formatCurrency(stats.averageAmount),
          },
        ]}
        actions={
          <Button
            onClick={handleAddExpense}
            className="h-11 px-6 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add New Expense
          </Button>
        }
      />

      {/* Modern Filters */}
      <ModernSectionCard
        title="🔍 Search & Filters"
        description="Find expenses by vendor, category, or other criteria for efficient expense management"
        icon={Filter}
        actions={
          <span className="text-sm font-medium text-gray-600">
            {pagination?.totalItems || 0} expenses found
          </span>
        }
      >
        <div className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Modern Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search expenses by vendor, notes, or category..."
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-10 h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
              </div>
            </div>

            {/* Modern Category Filter */}
            <div className="w-full md:w-64">
              <Select
                value={categoryFilter || "all"}
                onValueChange={handleCategoryFilter}
              >
                <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">📋 All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      💼 {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </ModernSectionCard>

      {/* Expenses Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            📊 Expenses
          </CardTitle>
          <CardDescription>
            {pagination?.totalItems || 0} expense(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort('date')}
                  >
                    Date {sortBy === 'date' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort('vendor')}
                  >
                    Vendor {sortBy === 'vendor' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort('category')}
                  >
                    Category {sortBy === 'category' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort('totalAmount')}
                  >
                    Amount {sortBy === 'totalAmount' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                        <Receipt className="h-8 w-8 text-gray-500" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        No expenses found
                      </h3>
                      <p className="text-sm text-gray-600 mb-6">
                        {search || categoryFilter
                          ? "Try adjusting your search or filters to find the expenses you're looking for."
                          : "Get started by adding your first expense to track clinic spending."}
                      </p>
                      {!search && !categoryFilter && (
                        <Button
                          onClick={handleAddExpense}
                          className="h-11 px-6 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add First Expense
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  expenses.map((expense) => (
                    <TableRow key={expense.expenseId}>
                      <TableCell>
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                          <span className="font-medium">📅 {formatDate(expense.date)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <Building className="h-4 w-4 mr-2 text-muted-foreground" />
                          <span className="font-medium">🏢 {expense.vendor}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={getCategoryColor(expense.category)}>
                          <div className="w-2 h-2 rounded-full mr-2 bg-current"></div>
                          {getCategoryLabel(expense.category)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center font-semibold text-lg">
                          <DollarSign className="h-4 w-4 mr-1 text-green-600" />
                          <span className="text-green-600">{formatCurrency(expense.totalAmount)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          {React.createElement(getExpenseTypeIcon(expense.expenseType), {
                            className: `h-4 w-4 mr-2 ${getExpenseTypeColor(expense.expenseType)}`
                          })}
                          <span className="capitalize font-medium">
                            {expense.expenseType === 'product' ? '📦 Product' : '📄 Service'}
                          </span>
                        </div>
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
                            <DropdownMenuLabel className="font-semibold text-gray-900">Expense Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                              onClick={() => handleViewExpense(expense)}
                              className="hover:bg-blue-50 hover:text-blue-900 transition-colors cursor-pointer"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleEditExpense(expense)}
                              className="hover:bg-emerald-50 hover:text-emerald-900 transition-colors cursor-pointer"
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Expense
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDeleteExpense(expense)}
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
                Showing {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} to {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} expenses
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
        </CardContent>
      </Card>

      {/* View Expense Sidebar */}
      <Sheet open={viewSidebarOpen} onOpenChange={setViewSidebarOpen}>
        <SheetContent side="right" className="w-96 overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              💰 Expense Details
            </SheetTitle>
            <SheetDescription>
              View detailed information about this expense record
            </SheetDescription>
          </SheetHeader>

          {selectedExpense && (
            <div className="mt-6 space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    🏢 {selectedExpense.vendor}
                  </h3>
                  <p className="text-blue-700 font-medium mt-1">
                    💼 {getCategoryLabel(selectedExpense.category)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <h4 className="font-medium text-sm text-muted-foreground mb-1 flex items-center gap-1">
                      📅 Date
                    </h4>
                    <p className="text-sm font-semibold">{formatDate(selectedExpense.date)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <h4 className="font-medium text-sm text-muted-foreground mb-1 flex items-center gap-1">
                      🏷️ Type
                    </h4>
                    <p className="text-sm font-semibold capitalize">
                      {selectedExpense.expenseType === 'product' ? '📦 Product' : '📄 Service'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
                    <h4 className="font-medium text-sm text-green-700 mb-1 flex items-center gap-1">
                      💰 Total Amount
                    </h4>
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(selectedExpense.totalAmount)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <h4 className="font-medium text-sm text-muted-foreground mb-1 flex items-center gap-1">
                      📊 Tax Rate
                    </h4>
                    <p className="text-lg font-semibold">{selectedExpense.taxPercentage}%</p>
                  </div>
                </div>

                {selectedExpense.expenseType === 'product' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                      <h4 className="font-medium text-sm text-purple-700 mb-1 flex items-center gap-1">
                        💵 Unit Cost
                      </h4>
                      <p className="text-lg font-semibold text-purple-600">
                        {selectedExpense.unitCost ? formatCurrency(selectedExpense.unitCost) : 'N/A'}
                      </p>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
                      <h4 className="font-medium text-sm text-orange-700 mb-1 flex items-center gap-1">
                        📦 Quantity
                      </h4>
                      <p className="text-lg font-semibold text-orange-600">
                        {selectedExpense.quantity || 'N/A'}
                      </p>
                    </div>
                  </div>
                )}

                {selectedExpense.notes && (
                  <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <h4 className="font-medium text-sm text-yellow-700 mb-2 flex items-center gap-1">
                      📝 Notes
                    </h4>
                    <p className="text-sm text-yellow-800 leading-relaxed">{selectedExpense.notes}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <h4 className="font-medium text-muted-foreground mb-1 flex items-center gap-1">
                      ⏰ Created
                    </h4>
                    <p className="font-semibold">{formatDate(selectedExpense.createdAt)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <h4 className="font-medium text-muted-foreground mb-1 flex items-center gap-1">
                      🔄 Last Updated
                    </h4>
                    <p className="font-semibold">{formatDate(selectedExpense.updatedAt)}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              🗑️ Delete Expense
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this expense from <strong>&quot;{expenseToDelete?.vendor}&quot;</strong>? 
              {expenseToDelete?.expenseType === 'product' && (
                <span className="block mt-2 p-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-700">
                  ⚠️ <strong>Warning:</strong> This will also reverse any inventory changes made by this product expense.
                </span>
              )}
              <span className="block mt-2 text-red-600 font-medium">
                🚨 This action cannot be undone.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? t('COMMON.DELETING') : t('COMMON.DELETE')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}