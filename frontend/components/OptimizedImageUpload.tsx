"use client";

import React from "react";
import UnifiedFileUpload, { FileUploadConfig } from "@/components/UnifiedFileUpload";
import { useUploadStaffImageMutation, useGetStaffImageQuery, useDeleteStaffImageMutation } from "@/store/api/staffImagesApi";

interface OptimizedImageUploadProps {
  userId: string;
  currentImageUrl?: string;
  onImageUploaded: (imageUrl: string) => void;
  maxSizeMB?: number;
  className?: string;
  label?: string;
  fallbackInitials?: string;
  disabled?: boolean;
}

export default function OptimizedImageUpload({
  userId,
  currentImageUrl,
  onImageUploaded,
  maxSizeMB = 5,
  className = "",
  label = "Profile Image",
  fallbackInitials = "??",
  disabled = false
}: OptimizedImageUploadProps) {
  // RTK Query hooks
  const [uploadStaffImage] = useUploadStaffImageMutation();
  const [deleteStaffImage] = useDeleteStaffImageMutation();
  const { data: imageData, refetch: refetchImage } = useGetStaffImageQuery(userId, {
    skip: !userId,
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

    const result = await uploadStaffImage({ userId, file }).unwrap();
    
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
    await deleteStaffImage(userId).unwrap();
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