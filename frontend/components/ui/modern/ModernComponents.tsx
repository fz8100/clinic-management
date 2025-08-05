"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  designSystem,
  getColorScheme,
  getCardClasses,
  getButtonClasses,
  getHeaderClasses,
} from "@/lib/designSystem";
import { LucideIcon } from "lucide-react";

// Modern Page Header Component
interface ModernPageHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  breadcrumb?: any;
  variant?:
    | "primary"
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "secondary"
    | "neutral";
  actions?: React.ReactNode;
  stats?: {
    label: string;
    value: string | number;
    trend?: "up" | "down" | "neutral";
    icon?: LucideIcon;
    color?: "green" | "red" | "yellow" | "blue";
  }[];
}

export const ModernPageHeader: React.FC<ModernPageHeaderProps> = ({
  title,
  description,
  icon: Icon,
  variant = "primary",
  actions,
  stats = [],
}) => {
  const colorScheme = getColorScheme(variant);

  return (
    <Card className={`${getCardClasses("base")} mb-6`}>
      <CardHeader
        className={`${getHeaderClasses(variant)} ${colorScheme.gradient}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {Icon && (
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                <Icon className="h-8 w-8 text-white" />
              </div>
            )}
            <div>
              <CardTitle className="text-2xl font-bold text-white">
                {title}
              </CardTitle>
              {description && (
                <CardDescription className="text-white/80 mt-1">
                  {description}
                </CardDescription>
              )}
            </div>
          </div>

          {(actions || stats.length > 0) && (
            <div className="flex items-center gap-4">
              {stats.map((stat, index) => (
                <div key={index} className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {stat.value}
                  </div>
                  <div className="text-sm text-white/70">{stat.label}</div>
                </div>
              ))}
              {actions}
            </div>
          )}
        </div>
      </CardHeader>
    </Card>
  );
};

// Modern Section Card Component
interface ModernSectionCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  variant?:
    | "primary"
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "secondary"
    | "neutral"
    | "tertiary";
  children: React.ReactNode;
  actions?: React.ReactNode;
  headerActions?: React.ReactNode;
  loading?: boolean;
  className?: string;
}

export const ModernSectionCard: React.FC<ModernSectionCardProps> = ({
  title,
  description,
  icon: Icon,
  variant = "primary",
  children,
  actions,
  headerActions,
  loading = false,
  className = "",
}) => {
  const colorScheme = getColorScheme(variant) || getColorScheme("primary");

  if (loading) {
    return (
      <Card className={`${getCardClasses("base")} ${className}`}>
        <CardHeader className="animate-pulse">
          <div className="h-6 bg-gray-300 rounded w-1/3 mb-2"></div>
          <div className="h-4 bg-gray-300 rounded w-1/2"></div>
        </CardHeader>
        <CardContent className="animate-pulse">
          <div className="space-y-3">
            <div className="h-4 bg-gray-300 rounded"></div>
            <div className="h-4 bg-gray-300 rounded w-5/6"></div>
            <div className="h-4 bg-gray-300 rounded w-4/6"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`${getCardClasses("elevated")} ${className}`}>
      <CardHeader
        className={`${getHeaderClasses(variant)} ${colorScheme.gradient}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Icon className="h-5 w-5 text-white" />
              </div>
            )}
            <div>
              <CardTitle className="text-lg font-bold text-white">
                {title}
              </CardTitle>
              {description && (
                <CardDescription className="text-white/80 mt-1">
                  {description}
                </CardDescription>
              )}
            </div>
          </div>
          {headerActions || actions}
        </div>
      </CardHeader>
      <CardContent className="p-6">{children}</CardContent>
    </Card>
  );
};

// Modern Stats Card Component
interface ModernStatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: LucideIcon;
  variant?:
    | "primary"
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "secondary"
    | "neutral";
  trend?: {
    value: string;
    isPositive: boolean;
  };
  onClick?: () => void;
}

export const ModernStatsCard: React.FC<ModernStatsCardProps> = ({
  title,
  value,
  description,
  icon: Icon,
  variant = "primary",
  trend,
  onClick,
}) => {
  const colorScheme = getColorScheme(variant);
  const isClickable = !!onClick;

  return (
    <Card
      className={`${getCardClasses(
        isClickable ? "interactive" : "elevated"
      )} bg-gradient-to-br ${colorScheme.bg}/30`}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
            {description && (
              <p className="text-sm text-gray-500">{description}</p>
            )}
            {trend && (
              <div
                className={`flex items-center gap-1 text-sm font-medium ${
                  trend.isPositive ? "text-emerald-600" : "text-red-600"
                }`}
              >
                <span>{trend.value}</span>
              </div>
            )}
          </div>

          {Icon && (
            <div
              className={`p-4 rounded-2xl ${colorScheme.gradient} shadow-lg`}
            >
              <Icon className="h-8 w-8 text-white" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Modern Action Card Component
interface ModernActionCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  variant?:
    | "primary"
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "secondary"
    | "neutral";
  onClick?: () => void;
  disabled?: boolean;
}

export const ModernActionCard: React.FC<ModernActionCardProps> = ({
  title,
  description,
  icon: Icon,
  variant = "primary",
  onClick,
  disabled = false,
}) => {
  const colorScheme = getColorScheme(variant);

  return (
    <Card
      className={`${getCardClasses("interactive")} ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      }`}
      onClick={disabled ? undefined : onClick}
    >
      <CardContent className="p-6 text-center">
        {Icon && (
          <div
            className={`inline-flex p-4 rounded-2xl ${colorScheme.gradient} shadow-lg mb-4`}
          >
            <Icon className="h-8 w-8 text-white" />
          </div>
        )}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        {description && <p className="text-sm text-gray-600">{description}</p>}
      </CardContent>
    </Card>
  );
};

// Modern Button Component
interface ModernButtonProps {
  children: React.ReactNode;
  variant?: keyof typeof designSystem.components.button;
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit" | "reset";
}

export const ModernButton: React.FC<ModernButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  loading = false,
  disabled = false,
  onClick,
  className = "",
  type = "button",
}) => {
  const sizeClasses = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-base",
    lg: "px-6 py-3 text-lg",
  };

  return (
    <Button
      type={type}
      className={`${getButtonClasses(variant)} ${
        sizeClasses[size]
      } ${className} ${
        loading || disabled ? "opacity-50 cursor-not-allowed" : ""
      }`}
      onClick={disabled || loading ? undefined : onClick}
      disabled={disabled || loading}
    >
      {loading ? (
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          Loading...
        </div>
      ) : (
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4" />}
          {children}
        </div>
      )}
    </Button>
  );
};

// Modern Form Section Component
interface ModernFormSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  icon?: LucideIcon;
}

export const ModernFormSection: React.FC<ModernFormSectionProps> = ({
  title,
  description,
  children,
  className = "",
  icon: Icon,
}) => {
  return (
    <div className={`${getCardClasses("base")} p-6 ${className}`}>
      <div className="mb-6">
        <div className="flex items-center space-x-2">
          {Icon && <Icon className="h-5 w-5 text-gray-700" />}
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        </div>
        {description && (
          <p className="text-sm text-gray-600 mt-1">{description}</p>
        )}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
};

// Modern Empty State Component
interface ModernEmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export const ModernEmptyState: React.FC<ModernEmptyStateProps> = ({
  title,
  description,
  icon: Icon,
  action,
}) => {
  return (
    <div className="text-center py-12">
      {Icon && (
        <div className="inline-flex p-4 rounded-full bg-gray-100 mb-4">
          <Icon className="h-12 w-12 text-gray-400" />
        </div>
      )}
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      {description && (
        <p className="text-gray-600 mb-6 max-w-md mx-auto">{description}</p>
      )}
      {action && (
        <ModernButton onClick={action.onClick}>{action.label}</ModernButton>
      )}
    </div>
  );
};

// Modern Loading State Component
interface ModernLoadingStateProps {
  title?: string;
  description?: string;
}

export const ModernLoadingState: React.FC<ModernLoadingStateProps> = ({
  title = "Loading...",
  description,
}) => {
  return (
    <div className="text-center py-12">
      <div className="inline-flex p-4 rounded-full bg-blue-100 mb-4">
        <div className="w-8 h-8 border-3 border-blue-300 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      {description && <p className="text-gray-600">{description}</p>}
    </div>
  );
};
