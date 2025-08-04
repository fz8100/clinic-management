"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { User } from "lucide-react";

interface ImageDisplayProps {
  imageUrl?: string;
  alt?: string;
  fallbackInitials?: string;
  size?: number;
  className?: string;
}

export default function ImageDisplay({
  imageUrl,
  alt = "Profile image",
  fallbackInitials = "??",
  size = 128,
  className = ""
}: ImageDisplayProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!imageUrl) {
      setIsLoading(false);
      setHasError(true);
    } else {
      setIsLoading(true);
      setHasError(false);
    }
  }, [imageUrl]);

  const handleImageLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  if (!imageUrl || hasError) {
    return (
      <div 
        className={`rounded-full bg-muted border-2 border-border flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        {fallbackInitials !== "??" ? (
          <span className="text-muted-foreground font-bold" style={{ fontSize: size * 0.3 }}>
            {fallbackInitials}
          </span>
        ) : (
          <User className="text-muted-foreground" style={{ width: size * 0.5, height: size * 0.5 }} />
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
      />
      
      {isLoading && (
        <div 
          className="absolute inset-0 rounded-full bg-muted border-2 border-border flex items-center justify-center"
          style={{ width: size, height: size }}
        >
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
        </div>
      )}
    </div>
  );
}