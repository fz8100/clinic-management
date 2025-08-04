// Modern chart theme with enhanced colors and styling
export const chartTheme = {
  // Modern color palette with good contrast and accessibility
  colors: {
    primary: '#0ea5e9',     // Sky blue
    secondary: '#8b5cf6',   // Violet
    success: '#10b981',     // Emerald
    warning: '#f59e0b',     // Amber
    danger: '#ef4444',      // Red
    info: '#06b6d4',        // Cyan
    purple: '#a855f7',      // Purple
    pink: '#ec4899',        // Pink
    indigo: '#6366f1',      // Indigo
    orange: '#f97316',      // Orange
    teal: '#14b8a6',        // Teal
    lime: '#84cc16',        // Lime
  },

  // Gradient definitions for modern look
  gradients: {
    primary: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
    secondary: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
    success: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    warning: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    danger: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
    info: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
    purple: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
    pink: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
    indigo: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
    orange: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
  },

  // Chart-specific color palettes
  chartPalettes: {
    // For appointment status pie chart
    appointmentStatus: [
      '#0ea5e9', // Scheduled - Sky blue
      '#10b981', // Completed - Emerald
      '#ef4444', // Cancelled - Red
      '#f59e0b', // No-show - Amber
      '#8b5cf6', // In-progress - Violet
      '#06b6d4', // Confirmed - Cyan
    ],
    
    // For multi-series charts
    multiSeries: [
      '#0ea5e9', // Primary
      '#10b981', // Success
      '#8b5cf6', // Secondary
      '#f59e0b', // Warning
      '#ec4899', // Pink
      '#6366f1', // Indigo
      '#14b8a6', // Teal
      '#f97316', // Orange
    ],

    // For revenue/financial charts
    financial: [
      '#10b981', // Positive - Green
      '#ef4444', // Negative - Red
      '#0ea5e9', // Neutral - Blue
      '#f59e0b', // Warning - Amber
    ],

    // For status indicators
    status: {
      active: '#10b981',
      inactive: '#6b7280',
      pending: '#f59e0b',
      critical: '#ef4444',
      warning: '#f59e0b',
      success: '#10b981',
      info: '#0ea5e9',
    }
  },

  // Modern styling options
  styles: {
    // Grid styling
    grid: {
      strokeDasharray: '2 4',
      stroke: '#e5e7eb',
      strokeOpacity: 0.5,
    },

    // Axis styling
    axis: {
      tick: {
        fontSize: 12,
        fill: '#6b7280',
        fontWeight: 500,
      },
      line: {
        stroke: '#e5e7eb',
        strokeWidth: 1,
      },
    },

    // Tooltip styling
    tooltip: {
      contentStyle: {
        backgroundColor: '#ffffff',
        border: 'none',
        borderRadius: '12px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        padding: '12px 16px',
        fontSize: '13px',
        fontWeight: 500,
      },
      labelStyle: {
        color: '#374151',
        fontWeight: 600,
        marginBottom: '4px',
      },
    },

    // Legend styling
    legend: {
      wrapperStyle: {
        fontSize: '13px',
        fontWeight: 500,
        color: '#6b7280',
      },
    },

    // Animation configurations
    animations: {
      duration: 800,
      easing: 'ease-out',
    },
  },

  // Chart-specific configurations
  chartConfig: {
    // Bar chart styling
    bar: {
      radius: [4, 4, 0, 0] as [number, number, number, number],
      strokeWidth: 0,
    },

    // Line chart styling
    line: {
      strokeWidth: 3,
      dot: {
        r: 5,
        strokeWidth: 2,
        fill: '#ffffff',
      },
      activeDot: {
        r: 7,
        strokeWidth: 2,
      },
    },

    // Pie chart styling
    pie: {
      outerRadius: '85%',
      innerRadius: '0%',
      paddingAngle: 2,
      cornerRadius: 8,
    },

    // Area chart styling
    area: {
      strokeWidth: 3,
      fillOpacity: 0.1,
    },
  },
};

// Utility functions for chart theming
export const getChartColor = (index: number, palette: string[] = chartTheme.chartPalettes.multiSeries): string => {
  return palette[index % palette.length];
};

export const getStatusColor = (status: string): string => {
  return chartTheme.chartPalettes.status[status as keyof typeof chartTheme.chartPalettes.status] || chartTheme.colors.info;
};

export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export const formatNumber = (value: number): string => {
  return new Intl.NumberFormat('en-US').format(value);
};

// Custom tooltip formatter
export const customTooltipFormatter = (value: any, name: string, props: any) => {
  if (name.toLowerCase().includes('revenue') || name.toLowerCase().includes('amount')) {
    return [formatCurrency(value), name];
  }
  return [formatNumber(value), name];
};