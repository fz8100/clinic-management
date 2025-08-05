"use client";

import React from "react";
import OptimizedImageDisplay from "@/components/OptimizedImageDisplay";
import { useGetPatientImageQuery } from "@/store/api/patientImagesApi";

interface PatientImageCellProps {
  patientId: string;
  firstName: string;
  lastName: string;
  size?: number;
}

export default function PatientImageCell({ 
  patientId, 
  firstName, 
  lastName, 
  size = 48 
}: PatientImageCellProps) {
  const { data: imageData } = useGetPatientImageQuery(patientId, {
    skip: !patientId,
  });

  const initials = `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`;

  return (
    <OptimizedImageDisplay
      imageUrl={imageData?.signedUrl}
      alt={`${firstName} ${lastName} photo`}
      fallbackInitials={initials}
      size={size}
      suppressErrors={true}
    />
  );
}