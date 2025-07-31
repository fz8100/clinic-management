"use client";

import React from "react";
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
  Area,
  AreaChart,
  ComposedChart,
  Legend,
} from "recharts";
import { chartTheme, getChartColor, formatCurrency, formatNumber, customTooltipFormatter } from "./chartTheme";

// Modern Appointment Trends Chart
interface AppointmentTrendsProps {
  data: Array<{
    name: string;
    appointments: number;
    revenue: number;
  }>;
}

export const ModernAppointmentTrendsChart: React.FC<AppointmentTrendsProps> = ({ data }) => {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={chartTheme.styles.tooltip.contentStyle}>
          <p style={chartTheme.styles.tooltip.labelStyle}>{`${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color, margin: '2px 0', fontSize: '13px' }}>
              {entry.name === 'appointments' 
                ? `Appointments: ${formatNumber(entry.value)}`
                : `Revenue: ${formatCurrency(entry.value)}`
              }
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height={380}>
      <ComposedChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <defs>
          <linearGradient id="appointmentsGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={chartTheme.colors.primary} stopOpacity={1} />
            <stop offset="100%" stopColor={chartTheme.colors.primary} stopOpacity={0.8} />
          </linearGradient>
          <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={chartTheme.colors.success} stopOpacity={0.3} />
            <stop offset="100%" stopColor={chartTheme.colors.success} stopOpacity={0.1} />
          </linearGradient>
        </defs>
        
        <CartesianGrid {...chartTheme.styles.grid} />
        <XAxis 
          dataKey="name" 
          tick={chartTheme.styles.axis.tick}
          axisLine={chartTheme.styles.axis.line}
          tickLine={false}
        />
        <YAxis 
          yAxisId="left"
          tick={chartTheme.styles.axis.tick}
          axisLine={chartTheme.styles.axis.line}
          tickLine={false}
        />
        <YAxis 
          yAxisId="right" 
          orientation="right"
          tick={chartTheme.styles.axis.tick}
          axisLine={chartTheme.styles.axis.line}
          tickLine={false}
          tickFormatter={(value) => `$${value/1000}k`}
        />
        
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={chartTheme.styles.legend.wrapperStyle} />
        
        <Bar
          yAxisId="left"
          dataKey="appointments"
          fill="url(#appointmentsGradient)"
          name="Appointments"
          radius={chartTheme.chartConfig.bar.radius}
          strokeWidth={0}
        />
        
        <Area
          yAxisId="right"
          type="monotone"
          dataKey="revenue"
          stroke={chartTheme.colors.success}
          strokeWidth={chartTheme.chartConfig.line.strokeWidth}
          fill="url(#revenueGradient)"
          name="Revenue"
          dot={false}
          activeDot={{ 
            r: 6, 
            stroke: chartTheme.colors.success, 
            strokeWidth: 2, 
            fill: '#ffffff',
            style: { filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }
          }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
};

// Modern Appointment Status Pie Chart
interface AppointmentStatusProps {
  data: Array<{
    name: string;
    value: number;
    color?: string;
  }>;
}

export const ModernAppointmentStatusChart: React.FC<AppointmentStatusProps> = ({ data }) => {
  const enhancedData = data.map((item, index) => ({
    ...item,
    color: item.color || getChartColor(index, chartTheme.chartPalettes.appointmentStatus),
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const total = enhancedData.reduce((sum, item) => sum + item.value, 0);
      const percentage = ((data.value / total) * 100).toFixed(1);
      
      return (
        <div style={chartTheme.styles.tooltip.contentStyle}>
          <p style={chartTheme.styles.tooltip.labelStyle}>{data.name}</p>
          <p style={{ color: data.color, margin: '2px 0', fontSize: '13px' }}>
            Count: {formatNumber(data.value)} ({percentage}%)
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
    <ResponsiveContainer width="100%" height={380}>
      <PieChart>
        <defs>
          {enhancedData.map((entry, index) => (
            <linearGradient key={index} id={`gradient-${index}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={entry.color} stopOpacity={1} />
              <stop offset="100%" stopColor={entry.color} stopOpacity={0.8} />
            </linearGradient>
          ))}
        </defs>
        
        <Pie
          data={enhancedData}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={renderCustomLabel}
          outerRadius={110}
          innerRadius={40}
          paddingAngle={3}
          dataKey="value"
          stroke="none"
          style={{ filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}
        >
          {enhancedData.map((entry, index) => (
            <Cell 
              key={`cell-${index}`} 
              fill={`url(#gradient-${index})`}
              style={{ 
                transition: 'all 0.3s ease',
              }}
            />
          ))}
        </Pie>
        
        <Tooltip content={<CustomTooltip />} />
        <Legend 
          verticalAlign="bottom" 
          height={36}
          wrapperStyle={{
            ...chartTheme.styles.legend.wrapperStyle,
            paddingTop: '20px',
          }}
          iconType="circle"
        />
      </PieChart>
    </ResponsiveContainer>
  );
};

// Modern Financial Overview Chart
interface FinancialOverviewProps {
  data: Array<{
    name: string;
    revenue: number;
    expenses: number;
    profit: number;
  }>;
}

export const ModernFinancialOverviewChart: React.FC<FinancialOverviewProps> = ({ data }) => {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={chartTheme.styles.tooltip.contentStyle}>
          <p style={chartTheme.styles.tooltip.labelStyle}>{`${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color, margin: '2px 0', fontSize: '13px' }}>
              {`${entry.name}: ${formatCurrency(entry.value)}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height={380}>
      <AreaChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <defs>
          <linearGradient id="revenueAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={chartTheme.colors.success} stopOpacity={0.3} />
            <stop offset="95%" stopColor={chartTheme.colors.success} stopOpacity={0.05} />
          </linearGradient>
          <linearGradient id="expensesAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={chartTheme.colors.danger} stopOpacity={0.3} />
            <stop offset="95%" stopColor={chartTheme.colors.danger} stopOpacity={0.05} />
          </linearGradient>
          <linearGradient id="profitAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={chartTheme.colors.primary} stopOpacity={0.3} />
            <stop offset="95%" stopColor={chartTheme.colors.primary} stopOpacity={0.05} />
          </linearGradient>
        </defs>
        
        <CartesianGrid {...chartTheme.styles.grid} />
        <XAxis 
          dataKey="name" 
          tick={chartTheme.styles.axis.tick}
          axisLine={chartTheme.styles.axis.line}
          tickLine={false}
        />
        <YAxis 
          tick={chartTheme.styles.axis.tick}
          axisLine={chartTheme.styles.axis.line}
          tickLine={false}
          tickFormatter={(value) => `$${value/1000}k`}
        />
        
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={chartTheme.styles.legend.wrapperStyle} />
        
        <Area
          type="monotone"
          dataKey="revenue"
          stackId="1"
          stroke={chartTheme.colors.success}
          fill="url(#revenueAreaGradient)"
          strokeWidth={2}
          name="Revenue"
        />
        <Area
          type="monotone"
          dataKey="expenses"
          stackId="2"
          stroke={chartTheme.colors.danger}
          fill="url(#expensesAreaGradient)"
          strokeWidth={2}
          name="Expenses"
        />
        <Area
          type="monotone"
          dataKey="profit"
          stackId="3"
          stroke={chartTheme.colors.primary}
          fill="url(#profitAreaGradient)"
          strokeWidth={2}
          name="Profit"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};

// Modern Patient Growth Chart
interface PatientGrowthProps {
  data: Array<{
    name: string;
    newPatients: number;
    totalPatients: number;
  }>;
}

export const ModernPatientGrowthChart: React.FC<PatientGrowthProps> = ({ data }) => {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={chartTheme.styles.tooltip.contentStyle}>
          <p style={chartTheme.styles.tooltip.labelStyle}>{`${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color, margin: '2px 0', fontSize: '13px' }}>
              {entry.name === 'newPatients' 
                ? `New Patients: ${formatNumber(entry.value)}`
                : `Total Patients: ${formatNumber(entry.value)}`
              }
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height={380}>
      <ComposedChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <defs>
          <linearGradient id="newPatientsGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={chartTheme.colors.secondary} stopOpacity={1} />
            <stop offset="100%" stopColor={chartTheme.colors.secondary} stopOpacity={0.8} />
          </linearGradient>
        </defs>
        
        <CartesianGrid {...chartTheme.styles.grid} />
        <XAxis 
          dataKey="name" 
          tick={chartTheme.styles.axis.tick}
          axisLine={chartTheme.styles.axis.line}
          tickLine={false}
        />
        <YAxis 
          yAxisId="left"
          tick={chartTheme.styles.axis.tick}
          axisLine={chartTheme.styles.axis.line}
          tickLine={false}
        />
        <YAxis 
          yAxisId="right" 
          orientation="right"
          tick={chartTheme.styles.axis.tick}
          axisLine={chartTheme.styles.axis.line}
          tickLine={false}
        />
        
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={chartTheme.styles.legend.wrapperStyle} />
        
        <Bar
          yAxisId="left"
          dataKey="newPatients"
          fill="url(#newPatientsGradient)"
          name="New Patients"
          radius={chartTheme.chartConfig.bar.radius}
          strokeWidth={0}
        />
        
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="totalPatients"
          stroke={chartTheme.colors.info}
          strokeWidth={chartTheme.chartConfig.line.strokeWidth}
          name="Total Patients"
          dot={{ 
            r: 5, 
            stroke: chartTheme.colors.info, 
            strokeWidth: 2, 
            fill: '#ffffff',
            style: { filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }
          }}
          activeDot={{ 
            r: 7, 
            stroke: chartTheme.colors.info, 
            strokeWidth: 2, 
            fill: '#ffffff',
            style: { filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }
          }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
};