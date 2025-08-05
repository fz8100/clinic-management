// Universal Design System for Clinic Management Application
// Modern UX design tokens and utilities

export const designSystem = {
  // Color palette with semantic meanings
  colors: {
    // Primary colors
    primary: {
      50: '#eff6ff',
      100: '#dbeafe', 
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6', // Main primary
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
    },
    
    // Success colors (Green/Emerald)
    success: {
      50: '#ecfdf5',
      100: '#d1fae5',
      200: '#a7f3d0',
      300: '#6ee7b7',
      400: '#34d399',
      500: '#10b981', // Main success
      600: '#059669',
      700: '#047857',
      800: '#065f46',
      900: '#064e3b',
    },
    
    // Warning colors (Amber/Orange)
    warning: {
      50: '#fffbeb',
      100: '#fef3c7',
      200: '#fde68a',
      300: '#fcd34d',
      400: '#fbbf24',
      500: '#f59e0b', // Main warning
      600: '#d97706',
      700: '#b45309',
      800: '#92400e',
      900: '#78350f',
    },
    
    // Danger colors (Red)
    danger: {
      50: '#fef2f2',
      100: '#fee2e2',
      200: '#fecaca',
      300: '#fca5a5',
      400: '#f87171',
      500: '#ef4444', // Main danger
      600: '#dc2626',
      700: '#b91c1c',
      800: '#991b1b',
      900: '#7f1d1d',
    },
    
    // Info colors (Cyan)
    info: {
      50: '#ecfeff',
      100: '#cffafe',
      200: '#a5f3fc',
      300: '#67e8f9',
      400: '#22d3ee',
      500: '#06b6d4', // Main info
      600: '#0891b2',
      700: '#0e7490',
      800: '#155e75',
      900: '#164e63',
    },
    
    // Secondary colors (Purple)
    secondary: {
      50: '#faf5ff',
      100: '#f3e8ff',
      200: '#e9d5ff',
      300: '#d8b4fe',
      400: '#c084fc',
      500: '#a855f7', // Main secondary
      600: '#9333ea',
      700: '#7c3aed',
      800: '#6b21a8',
      900: '#581c87',
    },
    
    // Neutral colors (Gray)
    neutral: {
      50: '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827',
    },
  },

  // Gradient definitions
  gradients: {
    primary: 'bg-gradient-to-br from-blue-500 to-blue-600',
    primaryLight: 'bg-gradient-to-br from-blue-400 to-blue-500',
    success: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
    successLight: 'bg-gradient-to-br from-emerald-400 to-emerald-500',
    warning: 'bg-gradient-to-br from-amber-500 to-orange-500',
    warningLight: 'bg-gradient-to-br from-amber-400 to-orange-400',
    danger: 'bg-gradient-to-br from-red-500 to-red-600',
    dangerLight: 'bg-gradient-to-br from-red-400 to-red-500',
    info: 'bg-gradient-to-br from-cyan-500 to-cyan-600',
    infoLight: 'bg-gradient-to-br from-cyan-400 to-cyan-500',
    secondary: 'bg-gradient-to-br from-purple-500 to-purple-600',
    secondaryLight: 'bg-gradient-to-br from-purple-400 to-purple-500',
    neutral: 'bg-gradient-to-br from-gray-500 to-gray-600',
    rainbow: 'bg-gradient-to-r from-purple-500 via-blue-500 to-emerald-500',
  },

  // Typography system
  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
    fontSize: {
      xs: ['0.75rem', { lineHeight: '1rem' }],
      sm: ['0.875rem', { lineHeight: '1.25rem' }],
      base: ['1rem', { lineHeight: '1.5rem' }],
      lg: ['1.125rem', { lineHeight: '1.75rem' }],
      xl: ['1.25rem', { lineHeight: '1.75rem' }],
      '2xl': ['1.5rem', { lineHeight: '2rem' }],
      '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
      '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
    },
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
    },
  },

  // Spacing system
  spacing: {
    xs: '0.5rem',   // 8px
    sm: '0.75rem',  // 12px
    md: '1rem',     // 16px
    lg: '1.5rem',   // 24px
    xl: '2rem',     // 32px
    '2xl': '3rem',  // 48px
    '3xl': '4rem',  // 64px
  },

  // Border radius
  borderRadius: {
    none: '0',
    sm: '0.125rem',
    base: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
    xl: '0.75rem',
    '2xl': '1rem',
    full: '9999px',
  },

  // Shadows
  shadows: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    base: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
    '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  },

  // Component variants
  components: {
    // Card variants
    card: {
      base: 'bg-white border-0 shadow-lg rounded-xl',
      elevated: 'bg-white border-0 shadow-xl rounded-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1',
      gradient: 'border-0 shadow-lg rounded-xl bg-gradient-to-br from-white to-gray-50/50',
      interactive: 'bg-white border-0 shadow-lg rounded-xl hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 cursor-pointer',
    },

    // Button variants
    button: {
      primary: 'bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold',
      success: 'bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold',
      warning: 'bg-gradient-to-br from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-semibold',
      danger: 'bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold',
      secondary: 'bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-semibold',
      outline: 'border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-gray-700 font-semibold',
      ghost: 'bg-transparent hover:bg-gray-100 text-gray-700 font-semibold',
    },

    // Header variants
    header: {
      primary: 'bg-gradient-to-r from-blue-500 to-blue-600 text-white',
      success: 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white',
      warning: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
      danger: 'bg-gradient-to-r from-red-500 to-red-600 text-white',
      info: 'bg-gradient-to-r from-cyan-500 to-cyan-600 text-white',
      secondary: 'bg-gradient-to-r from-purple-500 to-purple-600 text-white',
      neutral: 'bg-gradient-to-r from-gray-500 to-gray-600 text-white',
    },

    // Input variants
    input: {
      base: 'border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg transition-all duration-200',
      error: 'border-2 border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 rounded-lg transition-all duration-200',
      success: 'border-2 border-emerald-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 rounded-lg transition-all duration-200',
    },

    // Badge variants
    badge: {
      primary: 'bg-blue-100 text-blue-800 border border-blue-200',
      success: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      warning: 'bg-amber-100 text-amber-800 border border-amber-200',
      danger: 'bg-red-100 text-red-800 border border-red-200',
      info: 'bg-cyan-100 text-cyan-800 border border-cyan-200',
      secondary: 'bg-purple-100 text-purple-800 border border-purple-200',
      neutral: 'bg-gray-100 text-gray-800 border border-gray-200',
    },
  },

  // Animation classes
  animations: {
    fadeIn: 'animate-in fade-in duration-300',
    slideIn: 'animate-in slide-in-from-bottom-4 duration-300',
    scaleIn: 'animate-in zoom-in-95 duration-200',
    bounce: 'animate-bounce',
    pulse: 'animate-pulse',
    spin: 'animate-spin',
    ping: 'animate-ping',
  },

  // Responsive breakpoints
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },
};

// Utility functions
export const getColorScheme = (type: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary' | 'neutral' | 'tertiary') => {
  const schemes = {
    primary: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-800',
      icon: 'text-blue-600',
      gradient: designSystem.gradients.primary,
    },
    success: {
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      text: 'text-emerald-800',
      icon: 'text-emerald-600',
      gradient: designSystem.gradients.success,
    },
    warning: {
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      text: 'text-amber-800',
      icon: 'text-amber-600',
      gradient: designSystem.gradients.warning,
    },
    danger: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-800',
      icon: 'text-red-600',
      gradient: designSystem.gradients.danger,
    },
    info: {
      bg: 'bg-cyan-50',
      border: 'border-cyan-200',
      text: 'text-cyan-800',
      icon: 'text-cyan-600',
      gradient: designSystem.gradients.info,
    },
    secondary: {
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      text: 'text-purple-800',
      icon: 'text-purple-600',
      gradient: designSystem.gradients.secondary,
    },
    neutral: {
      bg: 'bg-gray-50',
      border: 'border-gray-200',
      text: 'text-gray-800',
      icon: 'text-gray-600',
      gradient: designSystem.gradients.neutral,
    },
    tertiary: {
      bg: 'bg-indigo-50',
      border: 'border-indigo-200',
      text: 'text-indigo-800',
      icon: 'text-indigo-600',
      gradient: designSystem.gradients.info, // Using info gradient as fallback
    },
  };
  
  return schemes[type];
};

export const getStatusColor = (status: string) => {
  const statusMap: Record<string, string> = {
    // Appointment statuses
    scheduled: 'warning',
    confirmed: 'info',
    'in-progress': 'primary',
    completed: 'success',
    cancelled: 'danger',
    'no-show': 'neutral',
    
    // General statuses
    active: 'success',
    inactive: 'neutral',
    pending: 'warning',
    suspended: 'danger',
    approved: 'success',
    rejected: 'danger',
    
    // Priority levels
    low: 'info',
    medium: 'warning',
    high: 'danger',
    critical: 'danger',
    
    // Payment statuses
    paid: 'success',
    unpaid: 'warning',
    overdue: 'danger',
    refunded: 'info',
  };
  
  return statusMap[status.toLowerCase()] || 'neutral';
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatNumber = (number: number): string => {
  return new Intl.NumberFormat('en-US').format(number);
};

export const formatDate = (date: string | Date, options?: Intl.DateTimeFormatOptions): string => {
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  };
  
  return new Date(date).toLocaleDateString('en-US', { ...defaultOptions, ...options });
};

export const formatTime = (date: string | Date): string => {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

// Component utility classes
export const getCardClasses = (variant: keyof typeof designSystem.components.card = 'base') => {
  return designSystem.components.card[variant];
};

export const getButtonClasses = (variant: keyof typeof designSystem.components.button = 'primary') => {
  const baseClasses = 'px-4 py-2 rounded-lg font-medium transition-all duration-200 border-0 shadow-lg hover:shadow-xl hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-offset-2';
  return `${baseClasses} ${designSystem.components.button[variant]}`;
};

export const getHeaderClasses = (variant: keyof typeof designSystem.components.header = 'primary') => {
  const baseClasses = 'rounded-t-lg';
  return `${baseClasses} ${designSystem.components.header[variant]}`;
};

export const getInputClasses = (variant: keyof typeof designSystem.components.input = 'base') => {
  const baseClasses = 'px-3 py-2 w-full';
  return `${baseClasses} ${designSystem.components.input[variant]}`;
};

export const getBadgeClasses = (variant: keyof typeof designSystem.components.badge = 'primary') => {
  const baseClasses = 'px-2 py-1 rounded-full text-xs font-medium';
  return `${baseClasses} ${designSystem.components.badge[variant]}`;
};