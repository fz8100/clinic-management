"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface OptimizedLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  prefetch?: boolean;
  showLoader?: boolean;
  onClick?: () => void;
}

export default function OptimizedLink({
  href,
  children,
  className,
  prefetch = true,
  showLoader = true,
  onClick,
  ...props
}: OptimizedLinkProps) {
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);

  const handleClick = () => {
    if (onClick) {
      onClick();
    }
    
    // Only show loading if navigating to a different page
    if (pathname !== href) {
      setIsNavigating(true);
    }
  };

  // Reset loading state when pathname changes
  useEffect(() => {
    setIsNavigating(false);
  }, [pathname]);

  return (
    <Link
      href={href}
      prefetch={prefetch}
      onClick={handleClick}
      className={cn(
        "relative inline-flex items-center transition-all duration-200",
        isNavigating && "opacity-75",
        className
      )}
      {...props}
    >
      {children}
      
      {showLoader && isNavigating && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
        </div>
      )}
    </Link>
  );
}

// Specialized components for different navigation types
export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "default",
  disabled = false,
  ...props
}: OptimizedLinkProps & {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
  disabled?: boolean;
}) {
  const baseClasses = "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2";
  
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 shadow-lg hover:shadow-xl",
    secondary: "bg-gray-600 text-white hover:bg-gray-700 focus:ring-gray-500 shadow-lg hover:shadow-xl",
    outline: "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-blue-500",
    ghost: "text-gray-700 hover:bg-gray-100 focus:ring-gray-500"
  };
  
  const sizes = {
    sm: "px-3 py-2 text-sm",
    default: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base"
  };

  return (
    <OptimizedLink
      href={href}
      className={cn(
        baseClasses,
        variants[variant],
        sizes[size],
        disabled && "opacity-50 cursor-not-allowed pointer-events-none"
      )}
      {...props}
    >
      {children}
    </OptimizedLink>
  );
}

export function NavigationLink({
  href,
  children,
  isActive = false,
  ...props
}: OptimizedLinkProps & {
  isActive?: boolean;
}) {
  return (
    <OptimizedLink
      href={href}
      className={cn(
        "flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200",
        isActive
          ? "bg-blue-100 text-blue-700 border-l-4 border-blue-600"
          : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
      )}
      {...props}
    >
      {children}
    </OptimizedLink>
  );
}