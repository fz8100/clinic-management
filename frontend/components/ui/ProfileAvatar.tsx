"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

// 🚀 NEW: Updated interface to accept user/patient objects with integrated image data
interface ProfileAvatarProps {
  user?: {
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
  // Legacy support - will be removed in future version
  userId?: string;
  userType?: 'staff' | 'patient' | 'user';
  firstName?: string;
  lastName?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallbackClassName?: string;
  suppressErrors?: boolean;
  showOnlineStatus?: boolean;
  onImageExpiringSoon?: (userId: string) => void;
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
  // Legacy props for backward compatibility
  userId,
  userType,
  firstName = "",
  lastName = "",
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

  // 🚀 NEW: Use integrated image data from user object
  // Support both new user object and legacy props
  const userData = user || {
    userId: userId || '',
    firstName: firstName,
    lastName: lastName,
    profileImage: undefined
  };

  const hasImage = userData.profileImage?.hasImage ?? false;
  const rawImageUrl = userData.profileImage?.imageUrl;
  
  // Only use imageUrl if hasImage is true AND we have a valid URL
  const imageUrl = hasImage && rawImageUrl && rawImageUrl.startsWith('https://') ? rawImageUrl : null;
  

  // Generate initials from name
  const getInitials = (first: string, last: string) => {
    if (!first && !last) return "??";
    const firstInitial = first ? first.charAt(0).toUpperCase() : "";
    const lastInitial = last ? last.charAt(0).toUpperCase() : "";
    return firstInitial + lastInitial;
  };

  const initials = getInitials(userData.firstName || '', userData.lastName || '');

  // 🚀 NEW: Check if image URL is expiring soon and notify parent
  const isExpiringSoon = useMemo(() => {
    if (!userData.profileImage?.expiresAt || !hasImage) return false;
    
    const now = new Date().getTime();
    const expiresAt = new Date(userData.profileImage.expiresAt).getTime();
    return expiresAt - now < 5 * 60 * 1000; // 5 minutes buffer
  }, [userData.profileImage?.expiresAt, hasImage]);

  useEffect(() => {
    if (isExpiringSoon && onImageExpiringSoon) {
      onImageExpiringSoon(userData.userId);
    }
  }, [isExpiringSoon, userData.userId, onImageExpiringSoon]);

  useEffect(() => {
    // If backend says hasImage is false or we don't have a valid URL, show fallback immediately
    if (!hasImage || !imageUrl) {
      setIsLoading(false);
      setHasError(true);
      setImageLoaded(false);
    } else {
      // Reset states to allow image loading to proceed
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
      console.warn(`ProfileAvatar: Image failed to load for user ${userData.userId}:`, {
        imageUrl,
        hasImage,
        profileImageData: userData.profileImage
      });
    }
  };

  // Show fallback if backend says no image, no valid URL, or if loading failed with error
  // Allow Image component to render and handle loading when we have valid image data
  if (!hasImage || !imageUrl || hasError) {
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
        alt={`${userData.firstName} ${userData.lastName} profile`}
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