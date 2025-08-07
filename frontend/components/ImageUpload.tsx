"use client";

import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, User } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { useUploadStaffImageMutation, useGetStaffImageQuery, useDeleteStaffImageMutation } from "@/store/api/staffImagesApi";

interface ImageUploadProps {
  userId: string;
  currentImageUrl?: string;
  onImageUploaded: (imageUrl: string) => void;
  maxSizeMB?: number;
  className?: string;
  label?: string;
  placeholder?: string;
}

export default function ImageUpload({
  userId,
  currentImageUrl,
  onImageUploaded,
  maxSizeMB = 5,
  className = "",
  label = "Profile Image",
  placeholder = "No image selected"
}: ImageUploadProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImageUrl || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
  // RTK Query hooks
  const [uploadStaffImage, { isLoading: isUploading }] = useUploadStaffImageMutation();
  const [deleteStaffImage, { isLoading: isDeleting }] = useDeleteStaffImageMutation();
  const { data: imageData, refetch: refetchImage } = useGetStaffImageQuery(userId, {
    skip: !userId,
  });

  const handleImageSelect = () => {
    fileInputRef.current?.click();
  };

  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast.error("Please select an image file");
      return;
    }

    // Check file size
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      toast.error(`Image size must be less than ${maxSizeMB}MB`);
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload to server using RTK Query
    try {
      const result = await uploadStaffImage({ userId, file }).unwrap();
      
      // Refetch the image to get the new signed URL
      const imageResult = await refetchImage();
      
      if (imageResult.data?.imageUrl) {
        onImageUploaded(imageResult.data.imageUrl);
        toast.success("Profile image uploaded successfully!");
      } else {
        console.warn('No imageUrl returned from server, using preview URL');
        // Fallback: use preview URL if server URL not available immediately
        onImageUploaded(previewUrl || '');
        toast.success("Profile image uploaded successfully!");
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to upload image");
      // Revert preview on error
      setPreviewUrl(currentImageUrl || null);
    } finally {
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = async () => {
    if (!previewUrl || isUploading || isDeleting) return;

    if (!confirm("Are you sure you want to remove this image?")) return;

    try {
      await deleteStaffImage(userId).unwrap();
      
      setPreviewUrl(null);
      onImageUploaded('');
      toast.success("Image removed successfully");
    } catch (error) {
      console.error('Delete error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to remove image");
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <Label>{label}</Label>
      
      {/* Image Preview */}
      <div className="flex flex-col items-center space-y-4">
        <div className="relative">
          {previewUrl ? (
            <div className="relative">
              <img
                src={previewUrl}
                alt="Profile image preview"
                className="w-32 h-32 rounded-full object-cover border-2 border-gray-200"
                crossOrigin="anonymous"
              />
              {!isUploading && !isDeleting && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                  onClick={handleRemoveImage}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ) : (
            <div className="w-32 h-32 rounded-full bg-gray-100 border-2 border-gray-200 flex items-center justify-center">
              <User className="h-16 w-16 text-gray-400" />
            </div>
          )}
          
          {isUploading && (
            <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            </div>
          )}
        </div>

        {/* Upload Button */}
        <Button
          type="button"
          variant="outline"
          onClick={handleImageSelect}
          disabled={isUploading || isDeleting}
          className="w-full"
        >
          <Upload className="h-4 w-4 mr-2" />
          {isUploading ? 'Uploading...' : 'Choose Image'}
        </Button>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageChange}
        />

        <p className="text-xs text-muted-foreground text-center">
          Supported formats: JPG, PNG, GIF, WebP. Max size: {maxSizeMB}MB
        </p>
      </div>
    </div>
  );
}