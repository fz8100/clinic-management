"use client";

import React from "react";
import ImageDisplay from "@/components/ImageDisplay";
import { useGetStaffImageQuery } from "@/store/api/staffImagesApi";

interface StaffImageCellProps {
  userId: string;
  firstName: string;
  lastName: string;
  size?: number;
}

export default function StaffImageCell({ 
  userId, 
  firstName, 
  lastName, 
  size = 48 
}: StaffImageCellProps) {
  const { data: imageData } = useGetStaffImageQuery(userId, {
    skip: !userId,
  });

  const initials = `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`;

  return (
    <ImageDisplay
      imageUrl={imageData?.signedUrl}
      alt={`${firstName} ${lastName} profile image`}
      fallbackInitials={initials}
      size={size}
    />
  );
}