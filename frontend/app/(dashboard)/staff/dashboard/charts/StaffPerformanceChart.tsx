"use client";

import React from "react";
import {
  RadialBarChart,
  RadialBar,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface StaffPerformanceChartProps {
  metrics?: {
    completionRate: number;
    averageSessionTime: number;
    patientSatisfaction: number;
  };
}

export const StaffPerformanceChart: React.FC<StaffPerformanceChartProps> = ({
  metrics
}) => {
  if (!metrics) {
    return (
      <div className="h-48 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="text-2xl mb-2">📊</div>
          <p>Performance data loading...</p>
        </div>
      </div>
    );
  }

  const data = [
    {
      name: 'Completion Rate',
      value: metrics.completionRate,
      fill: '#3B82F6',
    },
    {
      name: 'Avg Session Time',
      value: Math.min((metrics.averageSessionTime / 60) * 100, 100), // Convert to percentage of ideal time
      fill: '#10B981',
    },
    {
      name: 'Patient Satisfaction',
      value: (metrics.patientSatisfaction / 5) * 100, // Convert 5-star to percentage
      fill: '#F59E0B',
    },
  ];

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B'];

  return (
    <div className="space-y-4">
      {/* Performance Metrics Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">{metrics.completionRate}%</div>
          <div className="text-xs text-gray-500">Completion</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">{metrics.averageSessionTime}m</div>
          <div className="text-xs text-gray-500">Avg Session</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-yellow-600">{metrics.patientSatisfaction}/5</div>
          <div className="text-xs text-gray-500">Satisfaction</div>
        </div>
      </div>

      {/* Radial Chart */}
      <div className="h-32">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={25}
              outerRadius={50}
              paddingAngle={5}
              dataKey="value"
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex justify-center space-x-4 text-xs">
        {data.map((item, index) => (
          <div key={item.name} className="flex items-center space-x-1">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: COLORS[index] }}
            />
            <span className="text-gray-600">{item.name}</span>
          </div>
        ))}
      </div>

      {/* Performance Insights */}
      <div className="mt-4 space-y-2">
        {metrics.completionRate >= 90 && (
          <div className="flex items-center text-green-600 text-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full mr-2" />
            Excellent completion rate!
          </div>
        )}
        {metrics.patientSatisfaction >= 4.5 && (
          <div className="flex items-center text-blue-600 text-sm">
            <div className="w-2 h-2 bg-blue-500 rounded-full mr-2" />
            High patient satisfaction
          </div>
        )}
        {metrics.averageSessionTime <= 30 && (
          <div className="flex items-center text-purple-600 text-sm">
            <div className="w-2 h-2 bg-purple-500 rounded-full mr-2" />
            Efficient session times
          </div>
        )}
      </div>
    </div>
  );
};