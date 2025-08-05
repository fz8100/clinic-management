"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { User } from "lucide-react";
import { useGetStaffImageQuery } from "@/store/api/staffImagesApi";
import { useGetPatientImageQuery } from "@/store/api/patientImagesApi";
import { cn } from "@/lib/utils";

interface ProfileAvatarProps {
  userId: string;
  userType: 'staff' | 'patient' | 'user';
  firstName?: string;
  lastName?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallbackClassName?: string;
  suppressErrors?: boolean;
  showOnlineStatus?: boolean;
}

const sizeClasses = {
  sm: "w-8 h-8",
  md: "w-12 h-12", 
  lg: "w-16 h-16",
  xl: "w-32 h-32"
};

const fontSizes = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-lg", 
  xl: "text-2xl"
};

const iconSizes = {
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-8 w-8",
  xl: "h-16 w-16"
};

export default function ProfileAvatar({
  userId,
  userType,
  firstName = "",
  lastName = "",
  size = 'md',
  className = "",
  fallbackClassName = "",
  suppressErrors = true,
  showOnlineStatus = false
}: ProfileAvatarProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Conditionally fetch image based on user type
  const { 
    data: staffImageData, 
    error: staffImageError, 
    isLoading: isStaffImageLoading 
  } = useGetStaffImageQuery(userId, {
    skip: userType !== 'staff' && userType !== 'user'
  });

  const { 
    data: patientImageData, 
    error: patientImageError, 
    isLoading: isPatientImageLoading 
  } = useGetPatientImageQuery(userId, {
    skip: userType !== 'patient'
  });

  // Get the appropriate image data based on user type
  const imageData = userType === 'patient' ? patientImageData : staffImageData;
  const imageError = userType === 'patient' ? patientImageError : staffImageError;
  const isImageLoading = userType === 'patient' ? isPatientImageLoading : isStaffImageLoading;

  const imageUrl = imageData?.signedUrl;

  // Generate initials from name
  const getInitials = (first: string, last: string) => {
    if (!first && !last) return "??";
    const firstInitial = first ? first.charAt(0).toUpperCase() : "";
    const lastInitial = last ? last.charAt(0).toUpperCase() : "";
    return firstInitial + lastInitial;
  };

  const initials = getInitials(firstName, lastName);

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
    
    if (!suppressErrors && process.env.NODE_ENV === 'development') {
      console.warn(`Profile image failed to load for user ${userId}:`, imageUrl);
    }
  };

  // Show fallback if no URL, has error, or is still loading image data
  if (!imageUrl || hasError || !imageLoaded || isImageLoading) {
    return (
      <div className={cn("relative", className)}>
        <div 
          className={cn(
            "rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg",
            sizeClasses[size],
            fallbackClassName
          )}
        >
          {initials !== "??" ? (
            <span 
              className={cn(
                "text-white font-semibold select-none",
                fontSizes[size]
              )}
            >
              {initials}
            </span>
          ) : (
            <User 
              className={cn("text-white", iconSizes[size])} 
            />
          )}
        </div>
        
        {/* Loading indicator */}
        {isImageLoading && (
          <div 
            className={cn(
              "absolute inset-0 rounded-full bg-black/20 flex items-center justify-center",
              sizeClasses[size]
            )}
          >
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          </div>
        )}

        {/* Online status indicator */}
        {showOnlineStatus && (
          <div 
            className={cn(
              "absolute bottom-0 right-0 bg-green-500 rounded-full border-2 border-white",
              size === 'sm' ? "w-2 h-2" : size === 'md' ? "w-3 h-3" : "w-4 h-4"
            )}
          />
        )}
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <Image
        src={imageUrl}
        alt={`${firstName} ${lastName} profile`}
        width={size === 'sm' ? 32 : size === 'md' ? 48 : size === 'lg' ? 64 : 128}
        height={size === 'sm' ? 32 : size === 'md' ? 48 : size === 'lg' ? 64 : 128}
        className={cn(
          "rounded-full object-cover shadow-lg",
          sizeClasses[size]
        )}
        onLoad={handleImageLoad}
        onError={handleImageError}
        priority={size === 'xl'} // Prioritize larger profile images
      />
      
      {/* Loading state */}
      {isLoading && (
        <div 
          className={cn(
            "absolute inset-0 rounded-full bg-black/20 flex items-center justify-center",
            sizeClasses[size]
          )}
        >
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
        </div>
      )}
      
      {/* Online status indicator */}
      {showOnlineStatus && (
        <div 
          className={cn(
            "absolute bottom-0 right-0 bg-green-500 rounded-full border-2 border-white",
            size === 'sm' ? "w-2 h-2" : size === 'md' ? "w-3 h-3" : "w-4 h-4"
          )}
        />
      )}
    </div>
  );
}