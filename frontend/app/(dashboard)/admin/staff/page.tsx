"use client";

import React, { useState } from "react";
import { Plus, Eye, Edit, Trash2, UserPlus } from "lucide-react";
import { Button } from "../../../../components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../../../components/ui/sheet";
import { DataTable } from "../../../../components/ui/data-table";
import {
  useGetStaffQuery,
  useDeleteStaffMutation,
} from "../../../../store/api/staffApi";
import { useToast } from "../../../../hooks/useToast";
import Link from "next/link";

interface StaffMember {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: "active" | "inactive" | "suspended";
  clinicId: string;
  createdAt: string;
  updatedAt: string;
}

export default function AdminStaffPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  const {
    data: staffData,
    isLoading,
    error,
    refetch,
  } = useGetStaffQuery({ search: searchTerm });

  const [deleteStaff] = useDeleteStaffMutation();

  const handleDeleteStaff = async (staffId: string) => {
    if (window.confirm("Are you sure you want to remove this staff member?")) {
      try {
        await deleteStaff(staffId).unwrap();
        toast.success("Staff member removed successfully");
        refetch();
      } catch (error: any) {
        toast.error(error.data?.error || "Failed to remove staff member");
      }
    }
  };

  const handleViewStaff = (staff: StaffMember) => {
    setSelectedStaff(staff);
    setIsViewOpen(true);
  };

  const columns = [
    {
      key: "firstName" as keyof StaffMember,
      label: "First Name",
      sortable: true,
    },
    {
      key: "lastName" as keyof StaffMember,
      label: "Last Name",
      sortable: true,
    },
    {
      key: "email" as keyof StaffMember,
      label: "Email",
      sortable: true,
    },
    {
      key: "status" as keyof StaffMember,
      label: "Status",
      render: (status: string) => (
        <span
          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
            status === "active"
              ? "bg-green-100 text-green-800"
              : status === "suspended"
              ? "bg-yellow-100 text-yellow-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      ),
    },
    {
      key: "createdAt" as keyof StaffMember,
      label: "Created",
      render: (date: string) => new Date(date).toLocaleDateString(),
    },
    {
      key: "actions" as const,
      label: "Actions",
      render: (_: any, staff: StaffMember) => (
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleViewStaff(staff);
            }}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Link href={`/admin/staff/edit/${staff.userId}`}>
            <Button variant="ghost" size="sm">
              <Edit className="h-4 w-4" />
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteStaff(staff.userId);
            }}
            className="text-red-600 hover:text-red-800"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  if (error) {
    return (
      <div className="p-8">
        <div className="text-center text-red-600">
          Failed to load staff members. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
          <p className="text-gray-600 mt-1">Manage your clinic staff members</p>
        </div>
        <Link href="/admin/staff/create">
          <Button className="flex items-center space-x-2">
            <UserPlus className="h-4 w-4" />
            <span>Add Staff Member</span>
          </Button>
        </Link>
      </div>

      {/* Staff Table */}
      <DataTable
        data={(staffData?.staff || []) as StaffMember[]}
        columns={columns}
        searchKey="email"
        searchPlaceholder="Search staff by name or email..."
        onSearchChange={setSearchTerm}
        loading={isLoading}
        emptyMessage="No staff members found"
        onRowClick={handleViewStaff}
      />

      {/* View Staff Sidebar */}
      <Sheet open={isViewOpen} onOpenChange={setIsViewOpen}>
        <SheetContent className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle>Staff Details</SheetTitle>
          </SheetHeader>

          {selectedStaff && (
            <div className="mt-6 space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Basic Information</h3>
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Name
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {selectedStaff.firstName} {selectedStaff.lastName}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Email
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {selectedStaff.email}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Status
                    </label>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full mt-1 ${
                        selectedStaff.status === "active"
                          ? "bg-green-100 text-green-800"
                          : selectedStaff.status === "suspended"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {selectedStaff.status.charAt(0).toUpperCase() +
                        selectedStaff.status.slice(1)}
                    </span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Staff ID
                    </label>
                    <p className="text-sm text-gray-900 mt-1 font-mono">
                      {selectedStaff.userId}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Created At
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {new Date(selectedStaff.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Last Updated
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {new Date(selectedStaff.updatedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-3 pt-4 border-t">
                <Link
                  href={`/admin/staff/edit/${selectedStaff.userId}`}
                  className="flex-1"
                >
                  <Button variant="outline" className="w-full">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Staff
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  onClick={() => handleDeleteStaff(selectedStaff.userId)}
                  className="flex-1 text-red-600 border-red-300 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Remove Staff
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
