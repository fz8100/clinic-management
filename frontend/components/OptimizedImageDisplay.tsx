"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { User } from "lucide-react";

interface OptimizedImageDisplayProps {
  imageUrl?: string;
  alt?: string;
  fallbackInitials?: string;
  size?: number;
  className?: string;
  suppressErrors?: boolean; // New prop to suppress error logging/toasts
}

export default function OptimizedImageDisplay({
  imageUrl,
  alt = "Profile image",
  fallbackInitials = "??",
  size = 128,
  className = "",
  suppressErrors = true // Default to true since we have fallbacks
}: OptimizedImageDisplayProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    if (!imageUrl) {
      setIsLoading(false);
      setHasError(true);
      setImageLoaded(false);
    } else {
      setIsLoading(true);
      setHasError(false);
      setImageLoaded(false);
    }
  }, [imageUrl]);

  const handleImageLoad = () => {
    setIsLoading(false);
    setHasError(false);
    setImageLoaded(true);
  };

  const handleImageError = () => {
    setIsLoading(false);
    setHasError(true);
    setImageLoaded(false);
    
    // Only log errors if not suppressed and in development
    if (!suppressErrors && process.env.NODE_ENV === 'development') {
      console.warn(`Image failed to load: ${imageUrl}`);
    }
  };

  // Show fallback if no URL, has error, or is loading
  if (!imageUrl || hasError || !imageLoaded) {
    return (
      <div 
        className={`rounded-full bg-muted border-2 border-border flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        {fallbackInitials !== "??" ? (
          <span 
            className="text-muted-foreground font-semibold select-none" 
            style={{ fontSize: size * 0.35 }}
          >
            {fallbackInitials.toUpperCase()}
          </span>
        ) : (
          <User 
            className="text-muted-foreground" 
            style={{ width: size * 0.5, height: size * 0.5 }} 
          />
        )}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      <Image
        src={imageUrl}
        alt={alt}
        width={size}
        height={size}
        className="rounded-full object-cover border-2 border-border"
        onLoad={handleImageLoad}
        onError={handleImageError}
        priority={size > 100} // Prioritize larger images
      />
      
      {isLoading && (
        <div 
          className="absolute inset-0 rounded-full bg-muted border-2 border-border flex items-center justify-center"
          style={{ width: size, height: size }}
        >
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
        </div>
      )}
    </div>
  );
}