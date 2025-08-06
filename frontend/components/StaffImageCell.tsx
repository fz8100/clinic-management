"use client";

import React from "react";
import OptimizedImageDisplay from "@/components/OptimizedImageDisplay";

// 🚀 NEW: Updated to use integrated image data from staff object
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
  // 🚀 IMPROVEMENT: No additional API call needed!
  // Image data is already included in staff object from main API
  const initials = `${staff.firstName?.charAt(0) || ''}${staff.lastName?.charAt(0) || ''}`;

  return (
    <OptimizedImageDisplay
      imageUrl={staff.profileImage.imageUrl || undefined}
      alt={`${staff.firstName} ${staff.lastName} profile image`}
      fallbackInitials={initials}
      size={size}
      suppressErrors={true}
    />
  );
}