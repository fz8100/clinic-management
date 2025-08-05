"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useGetStaffQuery } from "@/store/api/staffApi";
import { useGetAvailablePermissionsQuery, useUpdateStaffPermissionsMutation } from "@/store/api/permissionsApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StaffSkeleton } from "@/components/ui/skeleton-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  UserCheck,
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Mail,
  Phone,
  Calendar,
  Activity,
  Eye,
  Edit,
  Shield,
  Ban,
  Trash2,
  User,
  Settings,
  BriefcaseIcon,
} from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/useToast";
import BlockCard from "@/components/ui/block-card";
import { ClipboardDocumentCheckIcon } from "@heroicons/react/24/outline";
import StaffImageCell from "@/components/StaffImageCell";
import { ModernPageHeader, ModernSectionCard, ModernStatsCard } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme, getStatusColor } from '@/lib/designSystem';

export default function StaffManagement() {
  const router = useRouter();
  const { toast } = useToast();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedStaff, setSelectedStaff] = useState<any>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showPermissionsDialog, setShowPermissionsDialog] = useState(false);

  // Fetch data - moved before conditional return
  const {
    data: staffData,
    isLoading,
    error,
  } = useGetStaffQuery({
    search: searchTerm || undefined,
    clinicId: clinicId || undefined,
    page: currentPage,
    limit: 10,
    sortBy: 'status'
  }, {
    skip: !clinicId,
  });

  // Permission management
  const { data: availablePermissions } = useGetAvailablePermissionsQuery();
  const [updateStaffPermissions, { isLoading: isUpdatingPermissions }] = useUpdateStaffPermissionsMutation();
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  // Redirect if not clinic admin or super admin
  if (userRole !== "clinic_admin" && userRole !== "super_admin") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Access Denied
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You don&apos;t have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  const staff = staffData?.staff || [];
  const pagination = staffData?.pagination;
  
  // Reset to page 1 when search changes
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  // Action Handlers
  const handleViewStaff = (staff: any) => {
    setSelectedStaff(staff);
    setShowViewDialog(true);
  };

  const handleEditStaff = (staff: any) => {
    router.push(`/clinic-admin/staff/edit/${staff.userId}`);
  };

  const handleViewSchedule = (staff: any) => {
    router.push(`/clinic-admin/staff/schedule/${staff.userId}`);
  };

  const handleManagePermissions = (staff: any) => {
    setSelectedStaff(staff);
    setSelectedPermissions(staff.permissions || []);
    setShowPermissionsDialog(true);
  };

  const handlePermissionToggle = (permissionKey: string, checked: boolean) => {
    if (checked) {
      setSelectedPermissions(prev => [...prev, permissionKey]);
    } else {
      setSelectedPermissions(prev => prev.filter(p => p !== permissionKey));
    }
  };

  const handleSavePermissions = async () => {
    if (!selectedStaff) return;

    try {
      await updateStaffPermissions({
        staffId: selectedStaff.userId,
        permissions: selectedPermissions
      }).unwrap();

      toast.success("Permissions updated successfully");
      setShowPermissionsDialog(false);
    } catch (error) {
      console.error('Failed to update permissions:', error);
      toast.error("Failed to update permissions");
    }
  };

  const handleDeactivateStaff = async (staff: any) => {
    if (
      confirm(
        `Are you sure you want to deactivate ${staff.firstName} ${staff.lastName}?`
      )
    ) {
      try {
        // TODO: Add API call for deactivation
        toast.success(
          `${staff.firstName} ${staff.lastName} has been deactivated`
        );
      } catch (error) {
        toast.error("Failed to deactivate staff member");
      }
    }
  };

  // Removed local getStatusBadge function - now using the design system's color scheme approach

  if (isLoading) {
    return <StaffSkeleton />;
  }

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title="Staff Management"
        description="Manage your clinic staff members, roles, permissions, and schedules with comprehensive tools"
        icon={UserCheck}
        variant="primary"
        actions={
          <Button 
            onClick={() => router.push("/clinic-admin/staff/new")}
            className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Staff Member
          </Button>
        }
        stats={[
          { 
            label: "Total Staff", 
            value: staff.length,
            trend: staff.length > 0 ? "up" : "neutral",
            icon: UserCheck
          },
          { 
            label: "Active Today", 
            value: staff.filter((s) => s.status === "active").length,
            trend: "up",
            icon: Activity
          },
          { 
            label: "Doctors", 
            value: staff.filter((s) => s.specialization === "doctor").length,
            icon: BriefcaseIcon
          },
          { 
            label: "Support Staff", 
            value: staff.filter((s) => s.specialization !== "doctor").length,
            icon: ClipboardDocumentCheckIcon
          }
        ]}
      />

      {/* Modern Stats Cards - removed as they're now in the header */}

      {/* Modern Search and Filters */}
      <ModernSectionCard 
        title="Search & Filter"
        description="Find and filter staff members by name, email, or role"
        icon={Search}
      >
        <div className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, email, or role..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-12 h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg transition-all duration-200"
              />
            </div>
            <Button 
              variant="outline"
              className="h-11 px-6 border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 transition-all duration-200"
            >
              <Filter className="mr-2 h-4 w-4" />
              Advanced Filter
            </Button>
          </div>
          {searchTerm && pagination && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                🔍 Showing {staff.length} of {pagination.totalItems} result{pagination.totalItems !== 1 ? 's' : ''} for &quot;<strong>{searchTerm}</strong>&quot;
              </p>
            </div>
          )}
        </div>
      </ModernSectionCard>

      {/* Modern Staff Table */}
      <ModernSectionCard 
        title="Staff Directory"
        description={`Complete list of ${staff.length} staff members with their roles, contact information, and status`}
        icon={User}
      >
        <div className="p-6">
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 border-b border-gray-200">
                  <TableHead className="font-semibold text-gray-900">Staff Member</TableHead>
                  <TableHead className="font-semibold text-gray-900">Role & Specialization</TableHead>
                  <TableHead className="font-semibold text-gray-900">Contact Info</TableHead>
                  <TableHead className="font-semibold text-gray-900">Status</TableHead>
                  <TableHead className="font-semibold text-gray-900">Last Active</TableHead>
                  <TableHead className="text-right font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((member, index) => {
                  const statusColorScheme = getColorScheme(getStatusColor(member.status || "active") as any);
                  return (
                    <TableRow 
                      key={member.userId}
                      className={`hover:bg-gray-50 transition-colors duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-25'}`}
                    >
                      <TableCell className="py-4">
                        <div className="flex items-center space-x-4">
                          <StaffImageCell
                            userId={member.userId}
                            firstName={member.firstName}
                            lastName={member.lastName}
                            size={48}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-gray-900 truncate">
                              {member.firstName} {member.lastName}
                            </div>
                            <div className="text-sm text-gray-600 truncate">
                              ID: {member.userId.slice(0, 8)}...
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="space-y-1">
                          <div className="font-medium text-gray-900">
                            {member.specialization || "General Staff"}
                          </div>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {member.role.replace("_", " ").toUpperCase()}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <Mail className="h-4 w-4 text-gray-400" />
                            <span className="truncate font-medium">{member.email}</span>
                          </div>
                          {member.phoneNumber && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Phone className="h-4 w-4 text-gray-400" />
                              <span>{member.phoneNumber}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${statusColorScheme.bg} ${statusColorScheme.text} ${statusColorScheme.border}`}>
                          <div className={`w-2 h-2 rounded-full mr-2 ${statusColorScheme.bg.replace('bg-', 'bg-').replace('-50', '-500')}`}></div>
                          {(member.status || "active").charAt(0).toUpperCase() + (member.status || "active").slice(1)}
                        </span>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">
                            {new Date(
                              member.lastActivity || member.createdAt
                            ).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right py-4">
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
                            <DropdownMenuLabel className="font-semibold text-gray-900">Staff Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                              onClick={() => handleViewStaff(member)}
                              className="hover:bg-blue-50 hover:text-blue-900 transition-colors"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Profile
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleEditStaff(member)}
                              className="hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleViewSchedule(member)}
                              className="hover:bg-purple-50 hover:text-purple-900 transition-colors"
                            >
                              <Calendar className="mr-2 h-4 w-4" />
                              View Schedule
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleManagePermissions(member)}
                              className="hover:bg-amber-50 hover:text-amber-900 transition-colors"
                            >
                              <Shield className="mr-2 h-4 w-4" />
                              Manage Permissions
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                              onClick={() => handleDeactivateStaff(member)}
                            >
                              <Ban className="mr-2 h-4 w-4" />
                              Deactivate
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {staff.length === 0 && (
              <div className="text-center py-16">
                <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                  <UserCheck className="h-10 w-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {searchTerm ? 'No staff members found' : 'No staff members yet'}
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  {searchTerm
                    ? `No staff members match "${searchTerm}". Try adjusting your search terms or check the spelling.`
                    : "Get started by adding your first staff member to begin managing your clinic team."}
                </p>
                {!searchTerm && (
                  <Button
                    onClick={() => router.push("/clinic-admin/staff/new")}
                    className="h-11 px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Your First Staff Member
                  </Button>
                )}
                {searchTerm && (
                  <Button
                    onClick={() => handleSearchChange('')}
                    variant="outline"
                    className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
                  >
                    Clear Search
                  </Button>
                )}
              </div>
            )}
          </div>
          
          {/* Pagination Controls */}
          {pagination && pagination.totalPages > 1 && (
            <div className="border-t border-gray-200 px-6 py-4 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Showing {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} to {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} staff members
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(pagination.currentPage - 1)}
                  disabled={!pagination.hasPreviousPage}
                  className="h-9 px-4 border-2 border-gray-300 hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
                >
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
                  className="h-9 px-4 border-2 border-gray-300 hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </ModernSectionCard>

      {/* View Staff Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Staff Profile</DialogTitle>
            <DialogDescription>
              View detailed information about the staff member.
            </DialogDescription>
          </DialogHeader>
          {selectedStaff && (
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-2xl font-medium text-primary-foreground">
                    {selectedStaff.firstName.charAt(0)}
                    {selectedStaff.lastName.charAt(0)}
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold">
                    {selectedStaff.firstName} {selectedStaff.lastName}
                  </h3>
                  <p className="text-sm text-muted-foreground capitalize">
                    {selectedStaff.role.replace("_", " ")}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <Label className="text-sm font-medium">Email</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedStaff.email}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Status</Label>
                  <div className="mt-1">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getColorScheme(getStatusColor(selectedStaff.status || "active") as any).bg} ${getColorScheme(getStatusColor(selectedStaff.status || "active") as any).text} ${getColorScheme(getStatusColor(selectedStaff.status || "active") as any).border}`}>
                      <div className={`w-2 h-2 rounded-full mr-2 ${getColorScheme(getStatusColor(selectedStaff.status || "active") as any).bg.replace('bg-', 'bg-').replace('-50', '-500')}`}></div>
                      {(selectedStaff.status || "active").charAt(0).toUpperCase() + (selectedStaff.status || "active").slice(1)}
                    </span>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Joined</Label>
                  <p className="text-sm text-muted-foreground">
                    {new Date(selectedStaff.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Last Active</Label>
                  <p className="text-sm text-muted-foreground">
                    {new Date(
                      selectedStaff.lastActivity || selectedStaff.createdAt
                    ).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex space-x-2 pt-4">
                <Button
                  size="sm"
                  onClick={() => {
                    setShowViewDialog(false);
                    handleEditStaff(selectedStaff);
                  }}
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Details
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowViewDialog(false);
                    handleViewSchedule(selectedStaff);
                  }}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  View Schedule
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Permissions Dialog */}
      <Dialog
        open={showPermissionsDialog}
        onOpenChange={setShowPermissionsDialog}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage Permissions</DialogTitle>
            <DialogDescription>
              Configure access permissions for {selectedStaff?.firstName}{" "}
              {selectedStaff?.lastName}.
            </DialogDescription>
          </DialogHeader>
          {selectedStaff && availablePermissions && (
            <div className="space-y-6">
              <div className="max-h-96 overflow-y-auto space-y-4">
                {Object.entries(availablePermissions.availablePermissions).map(([category, permissions]) => (
                  <div key={category} className="space-y-3">
                    <h4 className="font-semibold text-sm text-gray-900 capitalize border-b pb-1">
                      {category.replace('_', ' ')} Management
                    </h4>
                    <div className="space-y-3 pl-2">
                      {permissions.map((permission) => {
                        const isSelected = selectedPermissions.includes(permission.key);
                        return (
                          <div key={permission.key} className="flex items-center justify-between">
                            <div className="flex-1">
                              <Label className="text-sm font-medium cursor-pointer">
                                {permission.name}
                              </Label>
                              <p className="text-xs text-muted-foreground">
                                {permission.description}
                              </p>
                            </div>
                            <Switch
                              checked={isSelected}
                              onCheckedChange={(checked) => handlePermissionToggle(permission.key, checked)}
                              className="ml-4"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {selectedPermissions.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800 font-medium mb-2">
                    Selected Permissions ({selectedPermissions.length}):
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {selectedPermissions.map((permission) => (
                      <span key={permission} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {permission.split(':')[0]} {permission.split(':')[1] === 'write' ? '✏️' : '👁️'}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setShowPermissionsDialog(false)}
                  disabled={isUpdatingPermissions}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSavePermissions}
                  disabled={isUpdatingPermissions}
                >
                  {isUpdatingPermissions ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
