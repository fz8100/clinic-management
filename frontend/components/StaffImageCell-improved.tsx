// PROPOSED IMPROVEMENT - StaffImageCell with integrated image data
"use client";

import React from "react";
import OptimizedImageDisplay from "@/components/OptimizedImageDisplay";

interface StaffImageCellProps {
  staff: {
    userId: string;
    firstName: string;
    lastName: string;
    profileImage: {
      hasImage: boolean;
      imageUrl: string | null;
      s3Key: string | null;
      expiresAt: string | null;
    };
  };
  size?: number;
}

export default function StaffImageCell({ 
  staff,
  size = 48 
}: StaffImageCellProps) {
  const initials = `${staff.firstName?.charAt(0) || ''}${staff.lastName?.charAt(0) || ''}`;

  // 🚀 IMPROVEMENT: No additional API call needed!
  // Image data is already included in staff object from main API
  return (
    <OptimizedImageDisplay
      imageUrl={staff.profileImage.imageUrl}
      alt={`${staff.firstName} ${staff.lastName} profile image`}
      fallbackInitials={initials}
      size={size}
      suppressErrors={true}
    />
  );
}

// 🚀 ALTERNATIVE: Enhanced version with expiration handling
export function EnhancedStaffImageCell({ 
  staff,
  size = 48,
  onImageExpiringSoon, // Callback when URL needs refresh
}: StaffImageCellProps & {
  onImageExpiringSoon?: (staffId: string) => void;
}) {
  const initials = `${staff.firstName?.charAt(0) || ''}${staff.lastName?.charAt(0) || ''}`;

  // Check if image URL is expiring soon
  const isExpiringSoon = React.useMemo(() => {
    if (!staff.profileImage.expiresAt || !staff.profileImage.hasImage) return false;
    
    const now = new Date().getTime();
    const expiresAt = new Date(staff.profileImage.expiresAt).getTime();
    return expiresAt - now < 5 * 60 * 1000; // 5 minutes buffer
  }, [staff.profileImage.expiresAt, staff.profileImage.hasImage]);

  // Notify parent component if URL needs refresh
  React.useEffect(() => {
    if (isExpiringSoon && onImageExpiringSoon) {
      onImageExpiringSoon(staff.userId);
    }
  }, [isExpiringSoon, staff.userId, onImageExpiringSoon]);

  return (
    <OptimizedImageDisplay
      imageUrl={staff.profileImage.imageUrl}
      alt={`${staff.firstName} ${staff.lastName} profile image`}
      fallbackInitials={initials}
      size={size}
      suppressErrors={true}
    />
  );
}