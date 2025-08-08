"use client";

import React from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

interface StaffAppointmentStatusChartProps {
  metrics?: {
    total: number;
    today: number;
    thisWeek: number;
    completed: number;
    pending: number;
    cancelled: number;
  };
}

export const StaffAppointmentStatusChart: React.FC<StaffAppointmentStatusChartProps> = ({
  metrics
}) => {
  if (!metrics || metrics.total === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="text-2xl mb-2">📋</div>
          <p>No appointment data</p>
          <p className="text-sm text-gray-400">Status distribution will appear here</p>
        </div>
      </div>
    );
  }

  const data = [
    { name: 'Completed', value: metrics.completed, color: '#10B981' },
    { name: 'Pending', value: metrics.pending, color: '#F59E0B' },
    { name: 'Cancelled', value: metrics.cancelled, color: '#EF4444' },
  ].filter(item => item.value > 0); // Only show non-zero values

  const COLORS = {
    'Completed': '#10B981',
    'Pending': '#F59E0B',
    'Cancelled': '#EF4444',
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = ((data.value / metrics.total) * 100).toFixed(1);
      
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-800">{data.name}</p>
          <p className="text-sm text-gray-600">
            Count: {data.value} ({percentage}%)
          </p>
        </div>
      );
    }
    return null;
  };

  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    if (percent < 0.05) return null; // Don't show labels for slices less than 5%
    
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize="12"
        fontWeight="600"
        style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' }}
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="space-y-4">
      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="text-center">
          <div className="text-lg font-bold text-green-600">{metrics.completed}</div>
          <div className="text-xs text-gray-500">Completed</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold text-yellow-600">{metrics.pending}</div>
          <div className="text-xs text-gray-500">Pending</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold text-red-600">{metrics.cancelled}</div>
          <div className="text-xs text-gray-500">Cancelled</div>
        </div>
      </div>

      {/* Pie Chart */}
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={renderCustomLabel}
              outerRadius={60}
              innerRadius={25}
              paddingAngle={3}
              dataKey="value"
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[entry.name as keyof typeof COLORS]}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Status Indicators */}
      <div className="flex justify-center space-x-4">
        {data.map((item) => (
          <div key={item.name} className="flex items-center space-x-1">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs text-gray-600">{item.name}</span>
          </div>
        ))}
      </div>

      {/* Insights */}
      <div className="mt-4 space-y-1">
        {metrics.completed > 0 && (
          <div className="text-xs text-gray-600">
            Completion rate: {Math.round((metrics.completed / metrics.total) * 100)}%
          </div>
        )}
        {metrics.pending > 0 && (
          <div className="text-xs text-gray-600">
            {metrics.pending} appointments still pending
          </div>
        )}
      </div>
    </div>
  );
};