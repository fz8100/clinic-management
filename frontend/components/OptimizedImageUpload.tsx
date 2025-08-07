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
    // Handle 404 errors gracefully for missing images
    retry: (failureCount, error: any) => {
      // Don't retry on 404 (missing image) - this is expected behavior
      if (error?.status === 404 || error?.originalStatus === 404) {
        return false;
      }
      // Retry up to 2 times for other errors
      return failureCount < 2;
    },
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
      if (currentUser && userId === currentUser.userId) {
        const newImageData = {
          profileImage: {
            hasImage: true,
            imageUrl: imageResult.data?.imageUrl || null,
            s3Key: imageResult.data?.s3Key || result.s3Key || null,
            expiresAt: imageResult.data?.expiresAt || new Date(Date.now() + 3600000).toISOString()
          },
          // Update legacy fields for backward compatibility
          profileImageUrl: imageResult.data?.imageUrl || null,
          profileImageS3Key: imageResult.data?.s3Key || result.s3Key || null
        };
        
        dispatch(updateUser(newImageData));
      }
      
      // Always call the callback with the new image URL from the server
      if (imageResult.data?.imageUrl) {
        onImageUploaded(imageResult.data.imageUrl);
      } else {
        console.warn('No imageUrl returned from server after refetch');
        // Don't use object URL as fallback since it's not a real server URL
        throw new Error('Server did not return image URL after upload');
      }
      
    } catch (error) {
      console.error('Image upload failed:', error);
      
      // Clear any existing image data in auth state if upload failed
      if (currentUser && userId === currentUser.userId) {
        dispatch(updateUser({
          profileImage: {
            hasImage: false,
            imageUrl: null,
            s3Key: null,
            expiresAt: null
          },
          profileImageUrl: null,
          profileImageS3Key: null
        }));
      }
      
      // Don't show local fallback on error - let the parent component handle it
      onImageUploaded('');
      throw error; // Re-throw to let parent component show error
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