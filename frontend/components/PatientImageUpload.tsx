"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, User } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { useUploadPatientImageMutation, useGetPatientImageQuery, useDeletePatientImageMutation } from "@/store/api/patientImagesApi";

interface PatientImageUploadProps {
  patientId: string;
  currentImageUrl?: string;
  onImageUploaded: (imageUrl: string) => void;
  maxSizeMB?: number;
  className?: string;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  allowDelete?: boolean;
}

export default function PatientImageUpload({
  patientId,
  currentImageUrl,
  onImageUploaded,
  maxSizeMB = 5,
  className = "",
  label = "Patient Photo",
  placeholder = "No image selected",
  disabled = false,
  allowDelete = true
}: PatientImageUploadProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImageUrl || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
  // RTK Query hooks
  const [uploadPatientImage, { isLoading: isUploading }] = useUploadPatientImageMutation();
  const [deletePatientImage, { isLoading: isDeleting }] = useDeletePatientImageMutation();
  const { data: imageData, refetch: refetchImage } = useGetPatientImageQuery(patientId, {
    skip: !patientId,
  });

  // Update preview URL when external currentImageUrl changes
  React.useEffect(() => {
    if (currentImageUrl) {
      setPreviewUrl(currentImageUrl);
    }
  }, [currentImageUrl]);

  // Update preview URL when image query returns data  
  React.useEffect(() => {
    if (imageData?.signedUrl) {
      setPreviewUrl(imageData.signedUrl);
    }
  }, [imageData]);

  const handleImageSelect = () => {
    if (disabled) return;
    fileInputRef.current?.click();
  };

  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || disabled) return;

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
      const result = await uploadPatientImage({ patientId, file }).unwrap();
      
      // Refetch the image to get the new signed URL
      const imageResult = await refetchImage();
      
      if (imageResult.data?.signedUrl) {
        onImageUploaded(imageResult.data.signedUrl);
        toast.success("Patient photo uploaded successfully!");
      } else {
        // Fallback: use preview URL if signed URL not available immediately
        onImageUploaded(previewUrl || '');
        toast.success("Patient photo uploaded successfully!");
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
    if (!previewUrl || isUploading || isDeleting || disabled) return;

    if (!confirm("Are you sure you want to remove this patient photo?")) return;

    try {
      await deletePatientImage(patientId).unwrap();
      
      setPreviewUrl(null);
      onImageUploaded('');
      toast.success("Patient photo removed successfully");
    } catch (error) {
      console.error('Delete error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to remove image");
    }
  };

  const loading = isUploading || isDeleting;

  return (
    <div className={`space-y-4 ${className}`}>
      <Label>{label}</Label>
      
      {/* Image Preview */}
      <div className="flex flex-col items-center space-y-4">
        <div className="relative">
          {previewUrl ? (
            <div className="relative">
              <Image
                src={previewUrl}
                alt="Patient photo preview"
                width={128}
                height={128}
                className="w-32 h-32 rounded-full object-cover border-2 border-border"
              />
              {!loading && allowDelete && !disabled && (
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
            <div className="w-32 h-32 rounded-full bg-muted border-2 border-border flex items-center justify-center">
              <User className="h-16 w-16 text-muted-foreground" />
            </div>
          )}
          
          {loading && (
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
          disabled={loading || disabled}
          className="w-full"
        >
          <Upload className="h-4 w-4 mr-2" />
          {loading ? 'Processing...' : 'Choose Image'}
        </Button>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageChange}
          disabled={disabled}
        />

        <p className="text-xs text-muted-foreground text-center">
          Supported formats: JPG, PNG, GIF, WebP. Max size: {maxSizeMB}MB
        </p>
      </div>
    </div>
  );
}