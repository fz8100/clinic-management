"use client";

import React from "react";
import UnifiedFileUpload, { FileUploadConfig } from "@/components/UnifiedFileUpload";
import { useUploadPatientImageMutation, useGetPatientImageQuery, useDeletePatientImageMutation } from "@/store/api/patientImagesApi";

interface OptimizedPatientImageUploadProps {
  patientId: string;
  currentImageUrl?: string;
  onImageUploaded: (imageUrl: string) => void;
  maxSizeMB?: number;
  className?: string;
  label?: string;
  fallbackInitials?: string;
  disabled?: boolean;
}

export default function OptimizedPatientImageUpload({
  patientId,
  currentImageUrl,
  onImageUploaded,
  maxSizeMB = 5,
  className = "",
  label = "Patient Photo",
  fallbackInitials = "??",
  disabled = false
}: OptimizedPatientImageUploadProps) {
  // RTK Query hooks
  const [uploadPatientImage] = useUploadPatientImageMutation();
  const [deletePatientImage] = useDeletePatientImageMutation();
  const { data: imageData, refetch: refetchImage } = useGetPatientImageQuery(patientId, {
    skip: !patientId,
  });

  const config: FileUploadConfig = {
    type: 'image',
    accept: 'image/*',
    maxSizeMB,
    multiple: false,
    allowDelete: true,
    circular: true
  };

  const handleUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;

    const result = await uploadPatientImage({ patientId, file }).unwrap();
    
    // Refetch the image to get the new signed URL
    const imageResult = await refetchImage();
    
    if (imageResult.data?.signedUrl) {
      onImageUploaded(imageResult.data.signedUrl);
    } else {
      // Fallback: create object URL from file
      const objectUrl = URL.createObjectURL(file);
      onImageUploaded(objectUrl);
    }
  };

  const handleDelete = async () => {
    await deletePatientImage(patientId).unwrap();
    onImageUploaded('');
  };

  return (
    <UnifiedFileUpload
      config={config}
      currentImageUrl={currentImageUrl || imageData?.signedUrl}
      onUpload={handleUpload}
      onDelete={handleDelete}
      disabled={disabled}
      className={className}
      label={label}
      fallbackInitials={fallbackInitials}
    />
  );
}