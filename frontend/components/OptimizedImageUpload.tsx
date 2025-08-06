"use client";

import React from "react";
import UnifiedFileUpload, { FileUploadConfig } from "@/components/UnifiedFileUpload";
import { useUploadStaffImageMutation, useGetStaffImageQuery, useDeleteStaffImageMutation } from "@/store/api/staffImagesApi";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { selectCurrentUser, updateUser } from "@/store/slices/authSlice";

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
  // Redux hooks
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  
  // RTK Query hooks
  const [uploadStaffImage] = useUploadStaffImageMutation();
  const [deleteStaffImage] = useDeleteStaffImageMutation();
  const { data: imageData, refetch: refetchImage, error: imageError } = useGetStaffImageQuery(userId, {
    skip: !userId,
    // Suppress error logging for missing images since we have fallback UI
    errorPolicy: 'ignore',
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

    try {
      const result = await uploadStaffImage({ userId, file }).unwrap();
      
      // Refetch the image to get the new signed URL
      const imageResult = await refetchImage();
      
      // Update auth user state if this is the current user's profile
      if (currentUser && userId === currentUser.userId && imageResult.data?.imageUrl) {
        dispatch(updateUser({
          profileImage: {
            hasImage: true,
            imageUrl: imageResult.data.imageUrl,
            s3Key: imageResult.data.s3Key || result.s3Key,
            expiresAt: imageResult.data.expiresAt || new Date(Date.now() + 3600000).toISOString()
          },
          // Update legacy fields for backward compatibility
          profileImageUrl: imageResult.data.imageUrl,
          profileImageS3Key: imageResult.data.s3Key || result.s3Key
        }));
      }
      
      if (imageResult.data?.imageUrl) {
        onImageUploaded(imageResult.data.imageUrl);
      } else {
        // Fallback: create object URL from file
        const objectUrl = URL.createObjectURL(file);
        onImageUploaded(objectUrl);
      }
    } catch (error) {
      console.error('Image upload failed:', error);
      // Still show the image locally for better UX
      const objectUrl = URL.createObjectURL(file);
      onImageUploaded(objectUrl);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteStaffImage(userId).unwrap();
      
      // Update auth user state if this is the current user's profile
      if (currentUser && userId === currentUser.userId) {
        dispatch(updateUser({
          profileImage: {
            hasImage: false,
            imageUrl: null,
            s3Key: null,
            expiresAt: null
          },
          // Update legacy fields for backward compatibility
          profileImageUrl: null,
          profileImageS3Key: null
        }));
      }
      
      onImageUploaded('');
    } catch (error) {
      console.error('Image delete failed:', error);
      // Still remove the image from UI
      onImageUploaded('');
    }
  };

  // Determine the current image URL with proper fallback
  const displayImageUrl = currentImageUrl || imageData?.imageUrl || '';

  return (
    <UnifiedFileUpload
      config={config}
      currentImageUrl={displayImageUrl}
      onUpload={handleUpload}
      onDelete={handleDelete}
      disabled={disabled}
      className={className}
      label={label}
      fallbackInitials={fallbackInitials}
    />
  );
}