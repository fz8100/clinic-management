"use client";

import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { chartTheme, formatNumber } from "@/app/(dashboard)/clinic-admin/dashboard/chartTheme";

interface StockTrendsData {
  date: string;
  stock: number;
  minimumStock: number;
}

interface StockTrendsChartProps {
  data: StockTrendsData[];
  productName: string;
  height?: number;
}

export const StockTrendsChart: React.FC<StockTrendsChartProps> = ({ 
  data, 
  productName, 
  height = 200 
}) => {
  const [hasError, setHasError] = React.useState(false);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={chartTheme.styles.tooltip.contentStyle}>
          <p style={chartTheme.styles.tooltip.labelStyle}>{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color, margin: '2px 0', fontSize: '13px' }}>
              {entry.name === 'stock' 
                ? `Stock Level: ${formatNumber(entry.value)}`
                : `Min Stock: ${formatNumber(entry.value)}`
              }
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Generate sample data if none provided (for demo purposes)
  let chartData: StockTrendsData[] = [];
  
  try {
    chartData = data && data.length > 0 ? data : generateSampleStockData();
  } catch (error) {
    console.error('Error processing stock data:', error);
    setHasError(true);
  }

  // Error fallback
  if (hasError || !chartData || chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-center">
          <BarChart3 className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            {hasError ? 'Error loading chart data' : 'No stock data available'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Chart will show once stock history is available
          </p>
        </div>
      </div>
    );
  }

  try {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="stockGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={chartTheme.colors.primary} stopOpacity={0.3} />
              <stop offset="95%" stopColor={chartTheme.colors.primary} stopOpacity={0.05} />
            </linearGradient>
          </defs>
          
          <CartesianGrid {...chartTheme.styles.grid} />
          <XAxis 
            dataKey="date" 
            tick={chartTheme.styles.axis.tick}
            axisLine={chartTheme.styles.axis.line}
            tickLine={false}
            fontSize={10}
          />
          <YAxis 
            tick={chartTheme.styles.axis.tick}
            axisLine={chartTheme.styles.axis.line}
            tickLine={false}
            fontSize={10}
            width={35}
          />
          
          <Tooltip content={<CustomTooltip />} />
          
          {/* Minimum stock line */}
          <Line
            type="monotone"
            dataKey="minimumStock"
            stroke={chartTheme.colors.danger}
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={false}
            name="Min Stock"
          />
          
          {/* Stock level area */}
          <Area
            type="monotone"
            dataKey="stock"
            stroke={chartTheme.colors.primary}
            strokeWidth={2}
            fill="url(#stockGradient)"
            name="Stock Level"
            dot={{ 
              r: 3, 
              stroke: chartTheme.colors.primary, 
              strokeWidth: 2, 
              fill: '#ffffff'
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    );
  } catch (error) {
    console.error('Error rendering stock chart:', error);
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-center">
          <BarChart3 className="mx-auto h-8 w-8 text-red-400" />
          <p className="mt-2 text-sm text-red-600">Chart rendering error</p>
          <p className="text-xs text-muted-foreground mt-1">Please refresh to try again</p>
        </div>
      </div>
    );
  }
};

// Generate sample stock data for demonstration
function generateSampleStockData(): StockTrendsData[] {
  const data: StockTrendsData[] = [];
  const today = new Date();
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    // Generate realistic stock movement (declining trend with some fluctuation)
    const baseStock = 100 - (i * 2) + Math.random() * 20 - 10;
    const stock = Math.max(0, Math.round(baseStock));
    
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      stock,
      minimumStock: 15, // Fixed minimum stock level
    });
  }
  
  return data;
}