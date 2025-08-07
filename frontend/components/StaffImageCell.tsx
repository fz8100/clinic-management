"use client";

import React from "react";
import OptimizedImageDisplay from "@/components/OptimizedImageDisplay";
import { User } from "@/store/slices/authSlice";

interface StaffImageCellProps {
  staff: User;
  size?: number;
}

export default function StaffImageCell({ 
  staff,
  size = 48 
}: StaffImageCellProps) {
  const initials = `${staff.firstName?.charAt(0) || ''}${staff.lastName?.charAt(0) || ''}`;
  
  // Extract image URL with validation
  const imageUrl = staff.profileImage?.hasImage && staff.profileImage?.imageUrl 
    ? staff.profileImage.imageUrl 
    : null;

  return (
    <OptimizedImageDisplay
      imageUrl={imageUrl || undefined}
      alt={`${staff.firstName} ${staff.lastName} profile image`}
      fallbackInitials={initials}
      size={size}
      suppressErrors={true}
    />
  );
}