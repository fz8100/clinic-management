// PROPOSED IMPROVEMENT - ProfileAvatar with integrated image data
"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProfileAvatarProps {
  user: {
    userId: string;
    firstName?: string;
    lastName?: string;
    profileImage?: {
      hasImage: boolean;
      imageUrl: string | null;
      s3Key: string | null;
      expiresAt: string | null;
    };
  };
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallbackClassName?: string;
  suppressErrors?: boolean;
  showOnlineStatus?: boolean;
  onImageExpiringSoon?: (userId: string) => void; // Callback for URL refresh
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
  user,
  size = 'md',
  className = "",
  fallbackClassName = "",
  suppressErrors = true,
  showOnlineStatus = false,
  onImageExpiringSoon
}: ProfileAvatarProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  // 🚀 IMPROVEMENT: No additional API calls needed!
  const imageUrl = user.profileImage?.imageUrl;
  const hasImage = user.profileImage?.hasImage ?? false;

  // Generate initials from name
  const getInitials = (first: string = "", last: string = "") => {
    if (!first && !last) return "??";
    const firstInitial = first ? first.charAt(0).toUpperCase() : "";
    const lastInitial = last ? last.charAt(0).toUpperCase() : "";
    return firstInitial + lastInitial;
  };

  const initials = getInitials(user.firstName, user.lastName);

  // Check if image URL is expiring soon
  const isExpiringSoon = React.useMemo(() => {
    if (!user.profileImage?.expiresAt || !hasImage) return false;
    
    const now = new Date().getTime();
    const expiresAt = new Date(user.profileImage.expiresAt).getTime();
    return expiresAt - now < 5 * 60 * 1000; // 5 minutes buffer
  }, [user.profileImage?.expiresAt, hasImage]);

  // Notify parent component if URL needs refresh
  useEffect(() => {
    if (isExpiringSoon && onImageExpiringSoon) {
      onImageExpiringSoon(user.userId);
    }
  }, [isExpiringSoon, user.userId, onImageExpiringSoon]);

  useEffect(() => {
    if (!imageUrl || !hasImage) {
      setIsLoading(false);
      setHasError(true);
      setImageLoaded(false);
    } else {
      setIsLoading(true);
      setHasError(false);
      setImageLoaded(false);
    }
  }, [imageUrl, hasImage]);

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
      console.warn(`Profile image failed to load for user ${user.userId}:`, imageUrl);
    }
  };

  // Show fallback if no image, has error, or image hasn't loaded yet
  if (!hasImage || !imageUrl || hasError || !imageLoaded) {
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

  return (
    <div className={cn("relative", className)}>
      <Image
        src={imageUrl}
        alt={`${user.firstName} ${user.lastName} profile`}
        width={size === 'sm' ? 32 : size === 'md' ? 48 : size === 'lg' ? 64 : 128}
        height={size === 'sm' ? 32 : size === 'md' ? 48 : size === 'lg' ? 64 : 128}
        className={cn(
          "rounded-full object-cover shadow-lg",
          sizeClasses[size],
          // Add visual indicator if URL is expiring soon (for debugging)
          isExpiringSoon && process.env.NODE_ENV === 'development' ? "ring-2 ring-yellow-400" : ""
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