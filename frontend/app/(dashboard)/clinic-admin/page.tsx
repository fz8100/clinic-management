"use client";

import React, { useMemo, lazy, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import {
  selectUserRole,
  selectCurrentUser,
  selectUserClinic,
} from "@/store/slices/authSlice";
import { useGetClinicUsersQuery } from "@/store/api/usersApi";
import { useGetAppointmentsQuery } from "@/store/api/appointmentsApi";
import { useGetPatientsQuery } from "@/store/api/patientsApi";
import { useGetPaymentsQuery } from "@/store/api/paymentsApi";
import { useGetInventoryQuery } from "@/store/api/inventoryApi";
import { useGetAlertsQuery } from "@/store/api/alertsApi";
import { useGetDailyOverviewQuery } from "@/store/api/staffAvailabilityApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  Calendar,
  TrendingUp,
  DollarSign,
  Package,
  AlertTriangle,
  UserCheck,
  Clock,
  Activity,
  FileText,
  Eye,
} from "lucide-react";
import type { DashboardStats, InventoryAlert } from "./dashboard/types";

// Lazy load dashboard components with memoization
const StatsCards = React.memo(
  lazy(() =>
    import("./dashboard/StatsCards").then((m) => ({ default: m.StatsCards }))
  )
);
const InventoryAlerts = React.memo(
  lazy(() =>
    import("./dashboard/InventoryAlerts").then((m) => ({
      default: m.InventoryAlerts,
    }))
  )
);
const FinancialOverview = React.memo(
  lazy(() =>
    import("./dashboard/FinancialOverview").then((m) => ({
      default: m.FinancialOverview,
    }))
  )
);

// Import modern chart components
import {
  ModernAppointmentTrendsChart,
  ModernAppointmentStatusChart,
} from "./dashboard/ModernCharts";
import BlockCard from "@/components/ui/block-card";
import InventoryUpdateSidebar from "@/components/ui/inventory-update-sidebar";
import {
  CalendarDaysIcon,
  UsersIcon,
  CurrencyDollarIcon,
} from "@heroicons/react/24/outline";

// Mock data for charts - in production this would come from APIs
const appointmentTrendsData = [
  { name: "Jan", appointments: 120, revenue: 18000 },
  { name: "Feb", appointments: 135, revenue: 22000 },
  { name: "Mar", appointments: 149, revenue: 24379 },
  { name: "Apr", appointments: 162, revenue: 28000 },
  { name: "May", appointments: 178, revenue: 32000 },
  { name: "Jun", appointments: 185, revenue: 34379 },
];

const appointmentStatusData = [
  { name: "Scheduled", value: 45, color: "#06b6d4" },
  { name: "Completed", value: 38, color: "#22c55e" },
  { name: "Cancelled", value: 12, color: "#ef4444" },
  { name: "No-show", value: 5, color: "#f59e0b" },
];

export default function ClinicAdminDashboard() {
  const router = useRouter();
  const userRole = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);
  const clinicId = useAppSelector(selectUserClinic);
  const [isInventoryUpdateOpen, setIsInventoryUpdateOpen] =
    React.useState(false);

  const { data: staffData, isLoading: isLoadingStaff } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    {
      skip: !clinicId,
      // Increase cache time to reduce redundant requests
      keepUnusedDataFor: 300, // 5 minutes
    }
  );
  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery(clinicId ? { clinicId } : undefined, {
      skip: !clinicId,
      // Cache appointments for 2 minutes
      keepUnusedDataFor: 120,
    });
  const { data: patientsData, isLoading: isLoadingPatients } =
    useGetPatientsQuery(
      { clinicId: clinicId || "" },
      {
        skip: !clinicId,
        // Cache patient data for 5 minutes (relatively stable)
        keepUnusedDataFor: 300,
      }
    );
  const { data: paymentsData, isLoading: isLoadingPayments } =
    useGetPaymentsQuery(
      { clinicId: clinicId || "" },
      {
        skip: !clinicId,
        // Cache payment data for 10 minutes (less frequently changing)
        keepUnusedDataFor: 600,
      }
    );
  const { data: inventoryData, isLoading: isLoadingInventory } =
    useGetInventoryQuery(
      { clinicId: clinicId || "" },
      {
        skip: !clinicId,
        // Cache inventory for 2 minutes (stock levels change)
        keepUnusedDataFor: 120,
      }
    );
  const { data: alertsData, isLoading: isLoadingAlerts } = useGetAlertsQuery(
    { clinicId: clinicId || "" },
    {
      skip: !clinicId,
      // Cache alerts for 5 minutes
      keepUnusedDataFor: 300,
    }
  );

  // Get today's staff schedule overview
  const { data: dailyOverviewData, isLoading: isLoadingDailyOverview } =
    useGetDailyOverviewQuery(
      {
        clinicId: clinicId || "",
        date: new Date().toISOString().split("T")[0],
      },
      {
        skip: !clinicId,
        // Cache daily overview for 1 minute (frequently changing)
        keepUnusedDataFor: 60,
      }
    );

  // Calculate real metrics from data
  const totalStaff = staffData?.users?.length || 0;
  const todayAppointments =
    appointmentsData?.appointments?.filter(
      (apt) =>
        new Date(apt.appointmentDate).toDateString() ===
        new Date().toDateString()
    ).length || 0;
  const totalPatients = patientsData?.patients?.length || 0;
  const pendingAppointments =
    appointmentsData?.appointments?.filter((apt) => apt.status === "scheduled")
      .length || 0;

  // Calculate monthly revenue from payments
  const monthlyRevenue = useMemo(() => {
    if (!paymentsData?.payments) return 0;
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    return paymentsData.payments
      .filter((payment) => {
        const paymentDate = new Date(payment.paymentDate);
        return (
          paymentDate.getMonth() === currentMonth &&
          paymentDate.getFullYear() === currentYear
        );
      })
      .reduce((total, payment) => total + payment.totalAmount, 0);
  }, [paymentsData]);

  // Calculate monthly patient growth
  const monthlyPatientGrowth = useMemo(() => {
    if (!patientsData?.patients) return 0;
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    return patientsData.patients.filter((patient) => {
      const createdDate = new Date(patient.createdAt);
      return (
        createdDate.getMonth() === currentMonth &&
        createdDate.getFullYear() === currentYear
      );
    }).length;
  }, [patientsData]);

  // Calculate appointment trends data
  const appointmentTrendsData = useMemo(() => {
    if (!appointmentsData?.appointments || !paymentsData?.payments) return [];

    const last6Months = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthName = date.toLocaleDateString("en-US", { month: "short" });
      const month = date.getMonth();
      const year = date.getFullYear();

      const appointmentsInMonth = appointmentsData.appointments.filter(
        (apt) => {
          const aptDate = new Date(apt.appointmentDate);
          return aptDate.getMonth() === month && aptDate.getFullYear() === year;
        }
      ).length;

      const revenueInMonth = paymentsData.payments
        .filter((payment) => {
          const paymentDate = new Date(payment.paymentDate);
          return (
            paymentDate.getMonth() === month &&
            paymentDate.getFullYear() === year
          );
        })
        .reduce((total, payment) => total + payment.totalAmount, 0);

      last6Months.push({
        name: monthName,
        appointments: appointmentsInMonth,
        revenue: revenueInMonth,
      });
    }

    return last6Months;
  }, [appointmentsData, paymentsData]);

  // Calculate appointment status distribution
  const appointmentStatusData = useMemo(() => {
    if (!appointmentsData?.appointments) return [];

    const statusCounts = appointmentsData.appointments.reduce((acc, apt) => {
      acc[apt.status] = (acc[apt.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusColors = {
      scheduled: "#06b6d4",
      confirmed: "#3b82f6",
      completed: "#22c55e",
      cancelled: "#ef4444",
      "no-show": "#f59e0b",
      "in-progress": "#8b5cf6",
    };

    return Object.entries(statusCounts).map(([status, count]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1).replace("-", " "),
      value: count,
      color: statusColors[status as keyof typeof statusColors] || "#6b7280",
    }));
  }, [appointmentsData]);

  // Get today's appointments with real data
  const todaysAppointments = useMemo(() => {
    if (!appointmentsData?.appointments) return [];

    return appointmentsData.appointments
      .filter(
        (apt) =>
          new Date(apt.appointmentDate).toDateString() ===
          new Date().toDateString()
      )
      .sort(
        (a, b) =>
          new Date(a.appointmentDate).getTime() -
          new Date(b.appointmentDate).getTime()
      );
  }, [appointmentsData]);

  // Get only first 2 appointments for display
  const displayedAppointments = useMemo(() => {
    return todaysAppointments.slice(0, 2);
  }, [todaysAppointments]);

  // Calculate inventory alerts
  const lowStockItems = useMemo(() => {
    if (!inventoryData?.inventory) return [];

    return inventoryData.inventory.filter(
      (item) => item.quantity <= item.minimumStock && item.status === "active"
    );
  }, [inventoryData]);

  // Calculate total inventory value
  const totalInventoryValue = useMemo(() => {
    if (!inventoryData?.inventory) return 0;
    return inventoryData.inventory.reduce(
      (total, item) => total + item.quantity * item.unitPrice,
      0
    );
  }, [inventoryData]);

  // Calculate dashboard stats
  const dashboardStats: DashboardStats = useMemo(
    () => ({
      totalStaff,
      totalAppointments: todayAppointments,
      totalPatients,
      totalRevenue: monthlyRevenue,
      totalInventoryValue,
      criticalAlerts: lowStockItems.length,
    }),
    [
      totalStaff,
      todayAppointments,
      totalPatients,
      monthlyRevenue,
      totalInventoryValue,
      lowStockItems,
    ]
  );

  // Convert inventory alerts
  const inventoryAlerts: InventoryAlert[] = useMemo(
    () =>
      lowStockItems.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        currentStock: item.quantity,
        minimumStock: item.minimumStock,
        category: item.category,
      })),
    [lowStockItems]
  );

  // Redirect if not clinic admin
  if (userRole !== "clinic_admin") {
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

  return (
    <div className="h-full space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Clinic Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {user?.firstName}. Here's your clinic overview for
          today.
        </p>
      </div>

      {/* Key Metrics */}
      <Suspense
        fallback={
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-32 bg-gray-100 rounded-lg animate-pulse"
              ></div>
            ))}
          </div>
        }
      >
        <StatsCards
          stats={dashboardStats}
          isLoading={
            isLoadingStaff ||
            isLoadingAppointments ||
            isLoadingPatients ||
            isLoadingPayments ||
            isLoadingInventory
          }
        />
      </Suspense>

      {/* Modern Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Modern Appointment Trends */}
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50/50">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full"></div>
                  Appointment & Revenue Trends
                </CardTitle>
                <CardDescription className="text-gray-600 mt-1">
                  Monthly appointments and revenue over the last 6 months
                </CardDescription>
              </div>
              <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <ModernAppointmentTrendsChart data={appointmentTrendsData} />
          </CardContent>
        </Card>

        {/* Modern Appointment Status */}
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50/50">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <div className="w-2 h-2 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full"></div>
                  Appointment Status Distribution
                </CardTitle>
                <CardDescription className="text-gray-600 mt-1">
                  Current appointment breakdown by status
                </CardDescription>
              </div>
              <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
                <Activity className="h-5 w-5 text-white" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <ModernAppointmentStatusChart data={appointmentStatusData} />
          </CardContent>
        </Card>
      </div>

      {/* Enhanced Staff Schedule Section */}
      <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-indigo-50/30">
        <CardHeader className="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-t-lg">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-3 text-xl font-bold">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <UserCheck className="h-6 w-6" />
                </div>
                Staff Schedule - Today
              </CardTitle>
              <CardDescription className="text-indigo-100 mt-2">
                Current staff availability and schedule for{" "}
                <span className="font-semibold text-white">
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
              </CardDescription>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-white">
                {dailyOverviewData?.staffOverview?.length || 0}
              </div>
              <div className="text-sm text-indigo-200">Staff Members</div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoadingDailyOverview ? (
            <div className="flex items-center justify-center py-8">
              <Clock className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2">Loading staff schedules...</span>
            </div>
          ) : dailyOverviewData?.staffOverview ? (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {dailyOverviewData.staffOverview
                  .slice(0, 2)
                  .map((staff, index) => (
                    <div
                      key={staff.staffId}
                      className="p-4 border rounded-lg bg-background"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h4 className="font-medium text-foreground">
                            {staff.staffName}
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            {staff.specialization}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            router.push(
                              `/clinic-admin/staff/schedule/${staff.staffId}`
                            )
                          }
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View Schedule
                        </Button>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Availability:
                          </span>
                          <span
                            className={
                              staff.hasAvailabilitySet
                                ? "text-green-600"
                                : "text-orange-600"
                            }
                          >
                            {staff.hasAvailabilitySet ? "Set" : "Not Set"}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Today's Appointments:
                          </span>
                          <span className="text-foreground font-medium">
                            {staff.totalAppointments}
                          </span>
                        </div>

                        {/* Time slots preview */}
                        {staff.hasAvailabilitySet &&
                          staff.timeSlots.length > 0 && (
                            <div className="mt-2">
                              <p className="text-xs text-muted-foreground mb-1">
                                Available Times:
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {staff.timeSlots
                                  .filter((slot) => slot.isAvailable)
                                  .slice(0, 3)
                                  .map((slot, slotIndex) => (
                                    <span
                                      key={slotIndex}
                                      className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded"
                                    >
                                      {slot.startTime}-{slot.endTime}
                                    </span>
                                  ))}
                                {staff.timeSlots.filter(
                                  (slot) => slot.isAvailable
                                ).length > 3 && (
                                  <span className="text-xs text-muted-foreground">
                                    +
                                    {staff.timeSlots.filter(
                                      (slot) => slot.isAvailable
                                    ).length - 3}{" "}
                                    more
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                      </div>
                    </div>
                  ))}
              </div>

              {dailyOverviewData.staffOverview.length > 2 && (
                <div className="flex justify-center pt-4">
                  <Button
                    variant="outline"
                    onClick={() =>
                      router.push("/clinic-admin/staff/availability")
                    }
                  >
                    Show More Staff (
                    {dailyOverviewData.staffOverview.length - 2} remaining)
                  </Button>
                </div>
              )}

              {dailyOverviewData.staffOverview.length === 0 && (
                <div className="text-center py-8">
                  <UserCheck className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mt-2">
                    No staff members found
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mt-2">
                Unable to load staff schedules
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enhanced Today's Schedule & Alerts */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Modern Today's Schedule */}
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-cyan-50/30">
          <CardHeader className="bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-t-lg">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-3 text-lg font-bold">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <Clock className="h-5 w-5" />
                  </div>
                  Today's Schedule
                </CardTitle>
                <CardDescription className="text-cyan-100 mt-1">
                  Upcoming appointments and staff availability
                </CardDescription>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-white">
                  {todaysAppointments.length}
                </div>
                <div className="text-xs text-cyan-200">Appointments</div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {todaysAppointments.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mt-2">
                    No appointments scheduled for today
                  </p>
                </div>
              ) : (
                <>
                  {displayedAppointments.map((appointment) => (
                    <div
                      key={appointment.appointmentId}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-md cursor-pointer hover:bg-muted/70 transition-colors"
                      onClick={() => {
                        // Navigate to appointment details - this will be handled by the appointment details popup
                        router.push(
                          `/clinic-admin/appointments/daily?date=${
                            new Date().toISOString().split("T")[0]
                          }&appointmentId=${appointment.appointmentId}`
                        );
                      }}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="text-sm font-medium w-16">
                          {new Date(
                            appointment.appointmentDate
                          ).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            {patientsData?.patients?.find(
                              (p) => p.patientId === appointment.patientId
                            )?.firstName || "Unknown"}{" "}
                            {patientsData?.patients?.find(
                              (p) => p.patientId === appointment.patientId
                            )?.lastName || "Patient"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {staffData?.users?.find(
                              (s) => s.userId === appointment.staffId
                            )?.firstName || "Staff"}{" "}
                            • {appointment.type}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          appointment.status === "confirmed"
                            ? "bg-success-100 text-success-700"
                            : appointment.status === "scheduled"
                            ? "bg-blue-100 text-blue-700"
                            : appointment.status === "completed"
                            ? "bg-green-100 text-green-700"
                            : "bg-warning-100 text-warning-700"
                        }`}
                      >
                        {appointment.status}
                      </span>
                    </div>
                  ))}

                  {todaysAppointments.length > 2 && (
                    <div className="flex justify-center pt-4 border-t border-cyan-200/50">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          router.push(
                            `/clinic-admin/appointments/daily?date=${
                              new Date().toISOString().split("T")[0]
                            }`
                          );
                        }}
                        className="bg-white/50 border-cyan-300 text-cyan-700 hover:bg-cyan-50 hover:border-cyan-400 transition-all duration-200"
                      >
                        <Calendar className="h-4 w-4 mr-2" />
                        Show More ({todaysAppointments.length - 2} remaining)
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Modern Clinic Alerts & Tasks */}
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-orange-50/30">
          <CardHeader className="bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-t-lg">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-3 text-lg font-bold">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  Alerts & Tasks
                </CardTitle>
                <CardDescription className="text-orange-100 mt-1">
                  Important notifications and pending tasks
                </CardDescription>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-white">
                  {alertsData?.alerts?.length || 0}
                </div>
                <div className="text-xs text-orange-200">Active Alerts</div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {!alertsData?.alerts || alertsData.alerts.length === 0 ? (
                <div className="text-center py-8">
                  <AlertTriangle className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mt-2">
                    No alerts at this time
                  </p>
                </div>
              ) : (
                alertsData.alerts.slice(0, 4).map((alert) => {
                  const getSeverityStyles = (severity: string) => {
                    switch (severity) {
                      case "critical":
                        return "bg-red-50 border-red-200";
                      case "warning":
                        return "bg-yellow-50 border-yellow-200";
                      default:
                        return "bg-blue-50 border-blue-200";
                    }
                  };

                  const getSeverityTextColor = (severity: string) => {
                    switch (severity) {
                      case "critical":
                        return "text-red-800";
                      case "warning":
                        return "text-yellow-800";
                      default:
                        return "text-blue-800";
                    }
                  };

                  const getIcon = (type: string) => {
                    switch (type) {
                      case "inventory":
                        return <Package className="h-4 w-4 mt-0.5" />;
                      case "appointments":
                        return <Calendar className="h-4 w-4 mt-0.5" />;
                      case "financial":
                        return <FileText className="h-4 w-4 mt-0.5" />;
                      default:
                        return <AlertTriangle className="h-4 w-4 mt-0.5" />;
                    }
                  };

                  return (
                    <div
                      key={alert.alertId}
                      className={`flex items-start space-x-3 p-3 ${getSeverityStyles(
                        alert.severity
                      )} border rounded-md`}
                    >
                      <div className={getSeverityTextColor(alert.severity)}>
                        {getIcon(alert.type)}
                      </div>
                      <div className="flex-1">
                        <p
                          className={`text-sm font-medium ${getSeverityTextColor(
                            alert.severity
                          )}`}
                        >
                          {alert.title}
                        </p>
                        <p
                          className={`text-xs ${getSeverityTextColor(
                            alert.severity
                          )} opacity-75`}
                        >
                          {alert.description}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => router.push(alert.actionUrl)}
                      >
                        {alert.actionText}
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Financial Analytics Section */}
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-8 bg-gray-100 rounded animate-pulse mx-auto w-64"></div>
            <div className="grid gap-6 md:grid-cols-2">
              {Array.from({ length: 2 }).map((_, index) => (
                <div
                  key={index}
                  className="h-96 bg-gray-100 rounded-lg animate-pulse"
                ></div>
              ))}
            </div>
          </div>
        }
      >
        <FinancialOverview
          paymentsData={paymentsData}
          appointmentsData={appointmentsData}
          patientsData={patientsData}
          isLoading={
            isLoadingPayments || isLoadingAppointments || isLoadingPatients
          }
        />
      </Suspense>

      {/* Inventory Alerts Section */}
      <Suspense
        fallback={
          <div className="h-96 bg-gray-100 rounded-lg animate-pulse"></div>
        }
      >
        <InventoryAlerts
          alerts={inventoryAlerts}
          isLoading={isLoadingInventory}
        />
      </Suspense>

      {/* Modern Quick Actions */}
      <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-purple-50/30">
        <CardHeader className="bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-t-lg">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-3 text-xl font-bold">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <Activity className="h-6 w-6" />
                </div>
                Quick Actions
              </CardTitle>
              <CardDescription className="text-purple-100 mt-1">
                Common clinic management tasks
              </CardDescription>
            </div>
            <div className="flex space-x-2">
              <div className="w-2 h-2 bg-white/60 rounded-full animate-pulse"></div>
              <div
                className="w-2 h-2 bg-white/40 rounded-full animate-pulse"
                style={{ animationDelay: "0.5s" }}
              ></div>
              <div
                className="w-2 h-2 bg-white/20 rounded-full animate-pulse"
                style={{ animationDelay: "1s" }}
              ></div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <Button
              className="h-24 flex flex-col gap-3 bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => router.push("/clinic-admin/appointments")}
            >
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Calendar className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Appointments</span>
            </Button>
            <Button
              className="h-24 flex flex-col gap-3 bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => router.push("/clinic-admin/patients/new")}
            >
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Users className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Add Patient</span>
            </Button>
            <Button
              className="h-24 flex flex-col gap-3 bg-gradient-to-br from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => router.push("/clinic-admin/staff")}
            >
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <UserCheck className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Manage Staff</span>
            </Button>
            <Button
              className="h-24 flex flex-col gap-3 bg-gradient-to-br from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => router.push("/clinic-admin/invoices")}
            >
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <FileText className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Generate Report</span>
            </Button>
            <Button
              className="h-24 flex flex-col gap-3 bg-gradient-to-br from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => setIsInventoryUpdateOpen(true)}
            >
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Package className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Update Inventory</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Inventory Update Sidebar */}
      <InventoryUpdateSidebar
        isOpen={isInventoryUpdateOpen}
        onClose={() => setIsInventoryUpdateOpen(false)}
      />
    </div>
  );
}
