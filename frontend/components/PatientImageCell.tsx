"use client";

import React from "react";
import OptimizedImageDisplay from "@/components/OptimizedImageDisplay";

// 🚀 NEW: Updated to use integrated image data from patient object
interface PatientImageCellProps {
  patient: {
    patientId: string;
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

export default function PatientImageCell({ 
  patient,
  size = 48 
}: PatientImageCellProps) {
  // 🚀 IMPROVEMENT: No additional API call needed!
  // Image data is already included in patient object from main API
  const initials = `${patient.firstName?.charAt(0) || ''}${patient.lastName?.charAt(0) || ''}`;

  return (
    <OptimizedImageDisplay
      imageUrl={patient.profileImage.imageUrl || undefined}
      alt={`${patient.firstName} ${patient.lastName} photo`}
      fallbackInitials={initials}
      size={size}
      suppressErrors={true}
    />
  );
}