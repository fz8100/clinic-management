"use client";

import React from "react";
import ImageDisplay from "@/components/ImageDisplay";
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
    <ImageDisplay
      imageUrl={imageData?.signedUrl}
      alt={`${firstName} ${lastName} photo`}
      fallbackInitials={initials}
      size={size}
    />
  );
}