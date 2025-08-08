"use client";

import React, { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";

interface StaffAppointmentTrendsChartProps {
  appointments: any[];
  weeklyAppointments: number;
}

export const StaffAppointmentTrendsChart: React.FC<StaffAppointmentTrendsChartProps> = ({
  appointments,
  weeklyAppointments
}) => {
  const chartData = useMemo(() => {
    // Generate data for the last 7 days
    const data = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      const dayAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.appointmentDate);
        return aptDate.toDateString() === date.toDateString();
      });

      const completed = dayAppointments.filter(apt => apt.status === 'completed').length;
      const scheduled = dayAppointments.filter(apt => apt.status === 'scheduled').length;
      const total = dayAppointments.length;

      data.push({
        name: date.toLocaleDateString('en-US', { weekday: 'short' }),
        fullDate: date.toLocaleDateString(),
        total,
        completed,
        scheduled,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      });
    }

    return data;
  }, [appointments]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-800">{`${label} (${data.fullDate})`}</p>
          <div className="space-y-1 mt-2">
            <p className="text-sm">
              <span className="inline-block w-3 h-3 bg-blue-500 rounded-full mr-2"></span>
              Total: {data.total}
            </p>
            <p className="text-sm">
              <span className="inline-block w-3 h-3 bg-green-500 rounded-full mr-2"></span>
              Completed: {data.completed}
            </p>
            <p className="text-sm">
              <span className="inline-block w-3 h-3 bg-yellow-500 rounded-full mr-2"></span>
              Scheduled: {data.scheduled}
            </p>
            <p className="text-sm font-medium text-gray-700">
              Completion Rate: {data.completionRate}%
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  if (chartData.length === 0 || chartData.every(d => d.total === 0)) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="text-2xl mb-2">📅</div>
          <p>No appointment data available</p>
          <p className="text-sm text-gray-400">Data will appear once appointments are scheduled</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <defs>
            <linearGradient id="totalGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.05} />
            </linearGradient>
            <linearGradient id="completedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis 
            dataKey="name" 
            stroke="#6B7280"
            fontSize={12}
            tick={{ fill: '#6B7280' }}
          />
          <YAxis 
            stroke="#6B7280"
            fontSize={12}
            tick={{ fill: '#6B7280' }}
          />
          <Tooltip content={<CustomTooltip />} />
          
          <Area
            type="monotone"
            dataKey="total"
            stroke="#3B82F6"
            strokeWidth={2}
            fill="url(#totalGradient)"
            name="Total"
            dot={{ r: 4, fill: '#3B82F6' }}
            activeDot={{ r: 6, fill: '#3B82F6', stroke: '#fff', strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="completed"
            stroke="#10B981"
            strokeWidth={2}
            fill="url(#completedGradient)"
            name="Completed"
            dot={{ r: 3, fill: '#10B981' }}
            activeDot={{ r: 5, fill: '#10B981', stroke: '#fff', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};