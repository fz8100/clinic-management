"use client";

import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, User } from "lucide-react";
import { useToast } from "@/hooks/useToast";

interface ImageUploadProps {
  currentImageUrl?: string;
  onImageUploaded: (imageUrl: string) => void;
  uploadEndpoint: string;
  maxSizeMB?: number;
  className?: string;
  label?: string;
  placeholder?: string;
}

export default function ImageUpload({
  currentImageUrl,
  onImageUploaded,
  uploadEndpoint,
  maxSizeMB = 5,
  className = "",
  label = "Profile Image",
  placeholder = "No image selected"
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImageUrl || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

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

    // Upload to server
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('profileImage', file);

      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api";
      const cleanEndpoint = uploadEndpoint.startsWith('/api') ? uploadEndpoint.substring(4) : uploadEndpoint;
      const fullUploadUrl = uploadEndpoint.startsWith('http') ? uploadEndpoint : `${apiBaseUrl}${cleanEndpoint}`;
      
      const response = await fetch(fullUploadUrl, {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        let errorMessage = 'Upload failed';
        try {
          if (response.headers.get('content-type')?.includes('application/json')) {
            const errorData = await response.json();
            errorMessage = errorData.error || errorMessage;
          } else {
            errorMessage = `Server error: ${response.status} ${response.statusText}`;
          }
        } catch (parseError) {
          console.error('Error parsing error response:', parseError);
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      
      // Get the actual image URL for display
      const imageEndpoint = uploadEndpoint.replace('/upload/', '/').replace('/upload', '') + '/image';
      const cleanImageEndpoint = imageEndpoint.startsWith('/api') ? imageEndpoint.substring(4) : imageEndpoint;
      const fullImageUrl = imageEndpoint.startsWith('http') ? imageEndpoint : `${apiBaseUrl}${cleanImageEndpoint}`;
      
      const imageUrlResponse = await fetch(fullImageUrl, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (imageUrlResponse.ok) {
        const imageData = await imageUrlResponse.json();
        onImageUploaded(imageData.imageUrl);
        setPreviewUrl(imageData.imageUrl);
      }

      toast.success("Image uploaded successfully");

    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to upload image");
      // Revert preview on error
      setPreviewUrl(currentImageUrl || null);
    } finally {
      setIsUploading(false);
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = async () => {
    if (!previewUrl || isUploading) return;

    if (!confirm("Are you sure you want to remove this image?")) return;

    try {
      setIsUploading(true);
      
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4379/api";
      const deleteEndpoint = uploadEndpoint.replace('/upload/', '/').replace('/upload', '') + '/image';
      const cleanDeleteEndpoint = deleteEndpoint.startsWith('/api') ? deleteEndpoint.substring(4) : deleteEndpoint;
      const fullDeleteUrl = deleteEndpoint.startsWith('http') ? deleteEndpoint : `${apiBaseUrl}${cleanDeleteEndpoint}`;

      const response = await fetch(fullDeleteUrl, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Delete failed');
      }

      setPreviewUrl(null);
      onImageUploaded('');
      toast.success("Image removed successfully");

    } catch (error) {
      console.error('Delete error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to remove image");
    } finally {
      setIsUploading(false);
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
                alt="Preview"
                className="w-32 h-32 rounded-full object-cover border-2 border-border"
              />
              {!isUploading && (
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
          disabled={isUploading}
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