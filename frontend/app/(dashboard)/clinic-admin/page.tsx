"use client";

import React, { useMemo } from "react";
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
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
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
  const [isInventoryUpdateOpen, setIsInventoryUpdateOpen] = React.useState(false);

  const { data: staffData, isLoading: isLoadingStaff } = useGetClinicUsersQuery(
    clinicId ? { clinicId } : { clinicId: "" },
    { skip: !clinicId }
  );
  const { data: appointmentsData, isLoading: isLoadingAppointments } =
    useGetAppointmentsQuery(clinicId ? { clinicId } : undefined, {
      skip: !clinicId,
    });
  const { data: patientsData, isLoading: isLoadingPatients } =
    useGetPatientsQuery(
      { clinicId: clinicId || "" },
      {
        skip: !clinicId,
      }
    );
  const { data: paymentsData, isLoading: isLoadingPayments } =
    useGetPaymentsQuery(
      { clinicId: clinicId || "" },
      {
        skip: !clinicId,
      }
    );
  const { data: inventoryData, isLoading: isLoadingInventory } =
    useGetInventoryQuery(
      { clinicId: clinicId || "" },
      {
        skip: !clinicId,
      }
    );
  const { data: alertsData, isLoading: isLoadingAlerts } = useGetAlertsQuery(
    { clinicId: clinicId || "" },
    {
      skip: !clinicId,
      // Use 5-minute cache, will auto-refresh when inventory is updated
    }
  );

  // Get today's staff schedule overview
  const { data: dailyOverviewData, isLoading: isLoadingDailyOverview } =
    useGetDailyOverviewQuery(
      {
        clinicId: clinicId || "",
        date: new Date().toISOString().split("T")[0],
      },
      { skip: !clinicId }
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
      )
      .slice(0, 4); // Show first 4 appointments
  }, [appointmentsData]);

  // Calculate inventory alerts
  const lowStockItems = useMemo(() => {
    if (!inventoryData?.inventory) return [];

    return inventoryData.inventory.filter(
      (item) => item.quantity <= item.minimumStock && item.status === "active"
    );
  }, [inventoryData]);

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
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <BlockCard
          heading="Today's Appointments"
          value={todayAppointments}
          subText={`${pendingAppointments} pending confirmation`}
          icon={CalendarDaysIcon}
          color="bg-blue-500"
        />
        <BlockCard
          heading="Total Patients"
          value={totalPatients}
          subText={`${
            monthlyPatientGrowth > 0 ? "+" : ""
          }${monthlyPatientGrowth} this month`}
          icon={UsersIcon}
          color="bg-green-500"
        />

        <BlockCard
          heading="Total Staff"
          value={totalStaff}
          subText="All active today"
          icon={UsersIcon}
          color="bg-purple-500"
        />

        <BlockCard
          heading="Monthly Revenue"
          value={`$${monthlyRevenue.toLocaleString("en-US", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
          })}`}
          subText="This month's total"
          icon={CurrencyDollarIcon}
          color="bg-yellow-500"
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Appointment Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Appointment & Revenue Trends</CardTitle>
            <CardDescription>
              Monthly appointments and revenue over the last 6 months
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={appointmentTrendsData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Bar
                  yAxisId="left"
                  dataKey="appointments"
                  fill="#06b6d4"
                  name="Appointments"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#22c55e"
                  strokeWidth={3}
                  name="Revenue ($)"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Appointment Status */}
        <Card>
          <CardHeader>
            <CardTitle>Appointment Status</CardTitle>
            <CardDescription>
              Current appointment distribution by status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={appointmentStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {appointmentStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Staff Schedule Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Staff Schedule - Today
          </CardTitle>
          <CardDescription>
            Current staff availability and schedule for{" "}
            {new Date().toLocaleDateString()}
          </CardDescription>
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

      {/* Today's Schedule & Alerts */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Today's Schedule */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Today's Schedule
            </CardTitle>
            <CardDescription>
              Upcoming appointments and staff availability
            </CardDescription>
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
                todaysAppointments.map((appointment) => (
                  <div
                    key={appointment.appointmentId}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-md"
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
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Clinic Alerts & Tasks */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning-600" />
              Alerts & Tasks
            </CardTitle>
            <CardDescription>
              Important notifications and pending tasks
            </CardDescription>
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

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common clinic management tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <Button
              className="h-20 flex flex-col gap-2"
              onClick={() => router.push("/clinic-admin/appointments")}
            >
              <Calendar className="h-5 w-5" />
              <span className="text-sm">Appointments</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col gap-2"
              onClick={() => router.push("/clinic-admin/patients/new")}
            >
              <Users className="h-5 w-5" />
              <span className="text-sm">Add Patient</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col gap-2"
              onClick={() => router.push("/clinic-admin/staff")}
            >
              <UserCheck className="h-5 w-5" />
              <span className="text-sm">Manage Staff</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col gap-2"
              onClick={() => router.push("/clinic-admin/invoices")}
            >
              <FileText className="h-5 w-5" />
              <span className="text-sm">Generate Report</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col gap-2"
              onClick={() => setIsInventoryUpdateOpen(true)}
            >
              <Package className="h-5 w-5" />
              <span className="text-sm">Update Inventory</span>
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
