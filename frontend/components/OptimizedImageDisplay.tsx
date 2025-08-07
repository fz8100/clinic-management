"use client";

import React, { useState } from "react";
import { User } from "lucide-react";

interface OptimizedImageDisplayProps {
  imageUrl?: string;
  alt?: string;
  fallbackInitials?: string;
  size?: number;
  className?: string;
  suppressErrors?: boolean;
}

export default function OptimizedImageDisplay({
  imageUrl,
  alt = "Profile image",
  fallbackInitials = "??",
  size = 128,
  className = ""
}: OptimizedImageDisplayProps) {
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'error'>('loading');

  const handleLoad = () => {
    setLoadState('loaded');
  };

  const handleError = () => {
    setLoadState('error');
  };

  // If no URL or error, show fallback
  if (!imageUrl || loadState === 'error') {
    return (
      <div 
        className={`rounded-full bg-gray-100 border-2 border-gray-200 flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        {fallbackInitials && fallbackInitials !== "??" ? (
          <span 
            className="text-gray-600 font-semibold select-none" 
            style={{ fontSize: size * 0.35 }}
          >
            {fallbackInitials.toUpperCase()}
          </span>
        ) : (
          <User 
            className="text-gray-400" 
            style={{ width: size * 0.5, height: size * 0.5 }} 
          />
        )}
      </div>
    );
  }

  // Show loading while image loads
  if (loadState === 'loading') {
    return (
      <div className="relative" style={{ width: size, height: size }}>
        {/* Loading state with spinner */}
        <div 
          className={`rounded-full bg-gray-100 border-2 border-gray-200 flex items-center justify-center ${className}`}
          style={{ width: size, height: size }}
        >
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
        </div>
        {/* Hidden image that loads in background */}
        <img
          src={imageUrl}
          alt={alt}
          className="absolute inset-0 opacity-0 rounded-full object-cover border-2 border-gray-200"
          onLoad={handleLoad}
          onError={handleError}
          crossOrigin="anonymous"
          style={{ width: size, height: size }}
        />
      </div>
    );
  }

  // Show actual image once loaded
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      <img
        src={imageUrl}
        alt={alt}
        className="rounded-full object-cover border-2 border-gray-200"
        style={{ width: size, height: size }}
        crossOrigin="anonymous"
      />
    </div>
  );
}