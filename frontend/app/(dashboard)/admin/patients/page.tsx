"use client";

import React, { useState } from "react";
import { Plus, Eye, UserPlus, Users } from "lucide-react";
import { Button } from "../../../../components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "../../../../components/ui/sheet";
import { DataTable } from "../../../../components/ui/data-table";
import { useGetPatientsQuery } from "../../../../store/api/patientsApi";
import { useToast } from "../../../../hooks/useToast";
import Link from "next/link";

interface Patient {
  patientId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  gender?: string;
  status: "active" | "inactive";
  userId?: string;
  createdAt: string;
  updatedAt: string;
}

export default function AdminPatientsPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  const {
    data: patientsData,
    isLoading,
    error,
    refetch,
  } = useGetPatientsQuery({ search: searchTerm });

  const handleViewPatient = (patient: Patient) => {
    setSelectedPatient(patient);
    setIsViewOpen(true);
  };

  const columns = [
    {
      key: "firstName" as keyof Patient,
      label: "First Name",
      sortable: true,
    },
    {
      key: "lastName" as keyof Patient,
      label: "Last Name",
      sortable: true,
    },
    {
      key: "email" as keyof Patient,
      label: "Email",
      sortable: true,
      render: (email: string) => email || "Not provided",
    },
    {
      key: "phoneNumber" as keyof Patient,
      label: "Phone",
      render: (phone: string) => phone || "Not provided",
    },
    {
      key: "gender" as keyof Patient,
      label: "Gender",
      render: (gender: string) =>
        gender
          ? gender.charAt(0).toUpperCase() + gender.slice(1)
          : "Not specified",
    },
    {
      key: "status" as keyof Patient,
      label: "Status",
      render: (status: string) => (
        <span
          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
            status === "active"
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      ),
    },
    {
      key: "userId" as keyof Patient,
      label: "Account",
      render: (userId: string) => (
        <span
          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
            userId ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"
          }`}
        >
          {userId ? "Has Account" : "No Account"}
        </span>
      ),
    },
    {
      key: "createdAt" as keyof Patient,
      label: "Created",
      render: (date: string) => new Date(date).toLocaleDateString(),
    },
    {
      key: "actions" as const,
      label: "Actions",
      render: (_: any, patient: Patient) => (
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleViewPatient(patient);
            }}
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  if (error) {
    return (
      <div className="p-8">
        <div className="text-center text-red-600">
          Failed to load patients. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Patient Management
          </h1>
          <p className="text-gray-600 mt-1">Manage your clinic patients</p>
        </div>
        <Link href="/admin/patients/create">
          <Button className="flex items-center space-x-2">
            <UserPlus className="h-4 w-4" />
            <span>Add Patient</span>
          </Button>
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold">
                {patientsData?.count || 0}
              </h3>
              <p className="text-gray-600">Total Patients</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Users className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold">
                {patientsData?.patients?.filter((p) => p.status === "active")
                  .length || 0}
              </h3>
              <p className="text-gray-600">Active Patients</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Users className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold">
                {patientsData?.patients?.filter((p) => p.userId).length || 0}
              </h3>
              <p className="text-gray-600">With Accounts</p>
            </div>
          </div>
        </div>
      </div>

      {/* Patients Table */}
      <DataTable
        data={
          (patientsData?.patients?.map((p) => ({
            ...p,
            status: p.status === "active" ? "active" : "inactive",
          })) as Patient[]) || []
        }
        columns={columns}
        searchKey="email"
        searchPlaceholder="Search patients by name or email..."
        onSearchChange={setSearchTerm}
        loading={isLoading}
        emptyMessage="No patients found"
        onRowClick={handleViewPatient}
      />

      {/* View Patient Sidebar */}
      <Sheet open={isViewOpen} onOpenChange={setIsViewOpen}>
        <SheetContent className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle>Patient Details</SheetTitle>
          </SheetHeader>

          {selectedPatient && (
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
                      {selectedPatient.firstName} {selectedPatient.lastName}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Email
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {selectedPatient.email || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Phone
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {selectedPatient.phoneNumber || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Gender
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {selectedPatient.gender
                        ? selectedPatient.gender.charAt(0).toUpperCase() +
                          selectedPatient.gender.slice(1)
                        : "Not specified"}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Status
                    </label>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full mt-1 ${
                        selectedPatient.status === "active"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {selectedPatient.status.charAt(0).toUpperCase() +
                        selectedPatient.status.slice(1)}
                    </span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Account Status
                    </label>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full mt-1 ${
                        selectedPatient.userId
                          ? "bg-blue-100 text-blue-800"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {selectedPatient.userId
                        ? "Has Login Account"
                        : "No Login Account"}
                    </span>
                  </div>
                </div>
              </div>

              {/* System Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">System Information</h3>
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Patient ID
                    </label>
                    <p className="text-sm text-gray-900 mt-1 font-mono">
                      {selectedPatient.patientId}
                    </p>
                  </div>
                  {selectedPatient.userId && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        User ID
                      </label>
                      <p className="text-sm text-gray-900 mt-1 font-mono">
                        {selectedPatient.userId}
                      </p>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Created At
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {new Date(selectedPatient.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Last Updated
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {new Date(selectedPatient.updatedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Note */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> Patient management is view-only for
                  security and compliance reasons. Patient information can only
                  be updated through secure medical records systems.
                </p>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
