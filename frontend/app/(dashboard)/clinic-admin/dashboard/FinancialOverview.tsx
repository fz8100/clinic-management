"use client";

import React, { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ModernFinancialOverviewChart, ModernPatientGrowthChart } from "./ModernCharts";
import { TrendingUp, DollarSign, Users, Calendar } from "lucide-react";
import { chartTheme } from "./chartTheme";

interface FinancialOverviewProps {
  paymentsData?: any;
  appointmentsData?: any;
  patientsData?: any;
  isLoading?: boolean;
}

export const FinancialOverview: React.FC<FinancialOverviewProps> = ({
  paymentsData,
  appointmentsData,
  patientsData,
  isLoading
}) => {
  // Generate financial data for the last 6 months
  const financialData = useMemo(() => {
    if (!paymentsData?.payments) return [];

    const last6Months = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthName = date.toLocaleDateString("en-US", { month: "short" });
      const month = date.getMonth();
      const year = date.getFullYear();

      const monthlyPayments = paymentsData.payments.filter((payment: any) => {
        const paymentDate = new Date(payment.paymentDate);
        return paymentDate.getMonth() === month && paymentDate.getFullYear() === year;
      });

      const revenue = monthlyPayments.reduce((total: number, payment: any) => 
        total + payment.totalAmount, 0
      );

      // Estimate expenses as 40% of revenue for demo purposes
      const expenses = revenue * 0.4;
      const profit = revenue - expenses;

      last6Months.push({
        name: monthName,
        revenue,
        expenses,
        profit,
      });
    }

    return last6Months;
  }, [paymentsData]);

  // Generate patient growth data
  const patientGrowthData = useMemo(() => {
    if (!patientsData?.patients) return [];

    const last6Months = [];
    const today = new Date();
    let cumulativePatients = 0;

    for (let i = 5; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthName = date.toLocaleDateString("en-US", { month: "short" });
      const month = date.getMonth();
      const year = date.getFullYear();

      const newPatientsInMonth = patientsData.patients.filter((patient: any) => {
        const createdDate = new Date(patient.createdAt);
        return createdDate.getMonth() === month && createdDate.getFullYear() === year;
      }).length;

      cumulativePatients += newPatientsInMonth;

      last6Months.push({
        name: monthName,
        newPatients: newPatientsInMonth,
        totalPatients: cumulativePatients,
      });
    }

    return last6Months;
  }, [patientsData]);

  if (isLoading) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <Card key={index} className="animate-pulse border-0 shadow-lg">
            <CardHeader>
              <div className="h-6 bg-gray-300 rounded w-48 mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-64"></div>
            </CardHeader>
            <CardContent>
              <div className="h-80 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Financial Analytics Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Financial Analytics</h2>
        <p className="text-gray-600">Comprehensive financial and growth insights</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Financial Overview Chart */}
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-green-50/30">
          <CardHeader className="bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-t-lg">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-3 text-xl font-bold">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <DollarSign className="h-6 w-6" />
                  </div>
                  Financial Overview
                </CardTitle>
                <CardDescription className="text-green-100 mt-1">
                  Revenue, expenses, and profit trends over 6 months
                </CardDescription>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-white">
                  ${financialData.reduce((sum, item) => sum + item.revenue, 0).toLocaleString()}
                </div>
                <div className="text-xs text-green-200">
                  Total Revenue
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <ModernFinancialOverviewChart data={financialData} />
          </CardContent>
        </Card>

        {/* Patient Growth Chart */}
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-blue-50/30">
          <CardHeader className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-t-lg">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-3 text-xl font-bold">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <Users className="h-6 w-6" />
                  </div>
                  Patient Growth
                </CardTitle>
                <CardDescription className="text-blue-100 mt-1">
                  New patient acquisition and total patient growth
                </CardDescription>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-white">
                  {patientGrowthData.reduce((sum, item) => sum + item.newPatients, 0)}
                </div>
                <div className="text-xs text-blue-200">
                  New Patients (6M)
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <ModernPatientGrowthChart data={patientGrowthData} />
          </CardContent>
        </Card>
      </div>

      {/* Key Financial Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        {[
          {
            title: "Average Revenue/Month",
            value: `$${Math.round(financialData.reduce((sum, item) => sum + item.revenue, 0) / financialData.length).toLocaleString()}`,
            icon: TrendingUp,
            color: "from-green-500 to-green-600",
            bgColor: "from-white to-green-50/30"
          },
          {
            title: "Total Profit (6M)",
            value: `$${financialData.reduce((sum, item) => sum + item.profit, 0).toLocaleString()}`,
            icon: DollarSign,
            color: "from-emerald-500 to-emerald-600",
            bgColor: "from-white to-emerald-50/30"
          },
          {
            title: "Avg New Patients/Month",
            value: Math.round(patientGrowthData.reduce((sum, item) => sum + item.newPatients, 0) / patientGrowthData.length),
            icon: Users,
            color: "from-blue-500 to-blue-600",
            bgColor: "from-white to-blue-50/30"
          },
          {
            title: "Growth Rate",
            value: "+23.5%",
            icon: TrendingUp,
            color: "from-purple-500 to-purple-600",
            bgColor: "from-white to-purple-50/30"
          },
        ].map((metric, index) => {
          const Icon = metric.icon;
          return (
            <Card key={index} className={`border-0 shadow-lg bg-gradient-to-br ${metric.bgColor} hover:shadow-xl transition-all duration-300 hover:-translate-y-1`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">{metric.title}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{metric.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${metric.color} shadow-lg`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};