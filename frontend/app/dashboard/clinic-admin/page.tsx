"use client";

import React from "react";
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

  return (
    <div className="flex-1 space-y-6 p-6">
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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Today's Appointments
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayAppointments}</div>
            <p className="text-xs text-muted-foreground">
              {pendingAppointments} pending confirmation
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Patients
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPatients}</div>
            <p className="text-xs text-muted-foreground">+15 this month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Staff Members</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStaff}</div>
            <p className="text-xs text-muted-foreground">All active today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Monthly Revenue
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$35,420</div>
            <p className="text-xs text-muted-foreground">
              +12% from last month
            </p>
          </CardContent>
        </Card>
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
              {[
                {
                  time: "9:00 AM",
                  patient: "John Smith",
                  doctor: "Dr. Johnson",
                  type: "Consultation",
                  status: "confirmed",
                },
                {
                  time: "10:30 AM",
                  patient: "Sarah Wilson",
                  doctor: "Dr. Martinez",
                  type: "Follow-up",
                  status: "pending",
                },
                {
                  time: "11:45 AM",
                  patient: "Mike Brown",
                  doctor: "Dr. Johnson",
                  type: "Checkup",
                  status: "confirmed",
                },
                {
                  time: "2:15 PM",
                  patient: "Emma Davis",
                  doctor: "Dr. Martinez",
                  type: "Procedure",
                  status: "confirmed",
                },
              ].map((appointment, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-muted/50 rounded-md"
                >
                  <div className="flex items-center space-x-3">
                    <div className="text-sm font-medium w-16">
                      {appointment.time}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {appointment.patient}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {appointment.doctor} • {appointment.type}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${
                      appointment.status === "confirmed"
                        ? "bg-success-100 text-success-700"
                        : "bg-warning-100 text-warning-700"
                    }`}
                  >
                    {appointment.status}
                  </span>
                </div>
              ))}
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
              <div className="flex items-start space-x-3 p-3 bg-warning-50 border border-warning-200 rounded-md">
                <Package className="h-4 w-4 text-warning-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-warning-800">
                    Low inventory alert
                  </p>
                  <p className="text-xs text-warning-600">
                    Surgical masks running low (5 boxes left)
                  </p>
                </div>
                <Button size="sm" variant="outline">
                  Order
                </Button>
              </div>

              <div className="flex items-start space-x-3 p-3 bg-medical-50 border border-medical-200 rounded-md">
                <FileText className="h-4 w-4 text-medical-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-medical-800">
                    Insurance claims pending
                  </p>
                  <p className="text-xs text-medical-600">
                    12 claims need review and submission
                  </p>
                </div>
                <Button size="sm" variant="outline">
                  Review
                </Button>
              </div>

              <div className="flex items-start space-x-3 p-3 bg-success-50 border border-success-200 rounded-md">
                <Users className="h-4 w-4 text-success-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-success-800">
                    Staff performance review
                  </p>
                  <p className="text-xs text-success-600">
                    Monthly evaluations completed
                  </p>
                </div>
                <Button size="sm" variant="outline">
                  View
                </Button>
              </div>

              <div className="flex items-start space-x-3 p-3 bg-medical-50 border border-medical-200 rounded-md">
                <Activity className="h-4 w-4 text-medical-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-medical-800">
                    Equipment maintenance
                  </p>
                  <p className="text-xs text-medical-600">
                    X-ray machine service due next week
                  </p>
                </div>
                <Button size="sm" variant="outline">
                  Schedule
                </Button>
              </div>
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
              onClick={() =>
                router.push("/dashboard/clinic-admin/appointments")
              }
            >
              <Calendar className="h-5 w-5" />
              <span className="text-sm">Appointments</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <Users className="h-5 w-5" />
              <span className="text-sm">Add Patient</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <UserCheck className="h-5 w-5" />
              <span className="text-sm">Manage Staff</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <FileText className="h-5 w-5" />
              <span className="text-sm">Generate Report</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <Package className="h-5 w-5" />
              <span className="text-sm">Check Inventory</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
