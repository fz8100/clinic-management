"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { Upload, X, Check, AlertCircle, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/useToast";
import { 
  useUploadInventoryImageMutation,
  useDeleteInventoryImageMutation,
  useGetInventoryImageQuery 
} from "@/store/api/inventoryApi";

interface InventoryImageUploadProps {
  productId: string;
  onImageUploaded?: (imageUrl: string) => void;
  onImageDeleted?: () => void;
  maxSizeMB?: number;
  className?: string;
}

export default function InventoryImageUpload({
  productId,
  onImageUploaded,
  onImageDeleted,
  maxSizeMB = 5,
  className = "",
}: InventoryImageUploadProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [uploadImage, { isLoading: isUploading }] = useUploadInventoryImageMutation();
  const [deleteImage, { isLoading: isDeleting }] = useDeleteInventoryImageMutation();
  
  // Get current product image
  const { data: imageData, refetch } = useGetInventoryImageQuery(productId, {
    skip: !productId,
  });

  const handleFileSelect = async (file: File) => {
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please select a valid image file (JPEG, PNG, GIF, or WebP)');
      return;
    }

    // Validate file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxSizeMB) {
      toast.error(`Image size must be less than ${maxSizeMB}MB`);
      return;
    }

    try {
      const result = await uploadImage({ productId, imageFile: file }).unwrap();
      
      // Refetch image data to get new URL
      await refetch();
      
      toast.success('Product image uploaded successfully!');
      
      if (onImageUploaded && imageData?.imageUrl) {
        onImageUploaded(imageData.imageUrl);
      }
    } catch (error: any) {
      console.error('Image upload error:', error);
      toast.error(error.data?.message || 'Failed to upload image. Please try again.');
    }
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    // Reset input value to allow re-uploading the same file
    event.target.value = '';
  };

  const handleDeleteImage = async () => {
    if (!imageData?.s3Key) return;

    try {
      await deleteImage(productId).unwrap();
      await refetch();
      toast.success('Product image deleted successfully!');
      
      if (onImageDeleted) {
        onImageDeleted();
      }
    } catch (error: any) {
      console.error('Image delete error:', error);
      toast.error(error.data?.message || 'Failed to delete image. Please try again.');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    const imageFile = files.find(file => file.type.startsWith('image/'));
    
    if (imageFile) {
      handleFileSelect(imageFile);
    } else {
      toast.error('Please drop an image file');
    }
  };

  const hasImage = imageData?.imageUrl;
  const isLoading = isUploading || isDeleting;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Image Display or Upload Area */}
      <div
        className={`relative aspect-square rounded-xl border-2 border-dashed transition-all duration-200 ${
          isDragging
            ? 'border-blue-400 bg-blue-50'
            : hasImage
            ? 'border-gray-300 bg-gray-50'
            : 'border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-blue-50'
        } ${!hasImage && !isLoading ? 'cursor-pointer' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !hasImage && !isLoading && fileInputRef.current?.click()}
      >
        {isLoading && (
          <div className="absolute inset-0 bg-white/80 rounded-xl flex items-center justify-center z-10">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-600">
                {isUploading ? 'Uploading...' : 'Deleting...'}
              </p>
            </div>
          </div>
        )}

        {hasImage ? (
          <>
            <Image
              src={imageData.imageUrl}
              alt="Product image"
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover rounded-xl"
              onError={() => {
                toast.error('Failed to load product image');
              }}
            />
            
            {/* Delete Button */}
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="absolute top-2 right-2 h-8 w-8 p-0 rounded-full shadow-lg hover:shadow-xl transition-all duration-200"
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteImage();
              }}
              disabled={isLoading}
            >
              <X className="h-4 w-4" />
            </Button>

            {/* Replace Button */}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="absolute bottom-2 right-2 h-8 px-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              disabled={isLoading}
            >
              <Camera className="h-3 w-3 mr-1" />
              Replace
            </Button>
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-3 bg-gray-200 rounded-full flex items-center justify-center">
                <Upload className="h-6 w-6 text-gray-500" />
              </div>
              <p className="text-sm font-medium text-gray-700 mb-1">
                {isDragging ? 'Drop image here' : 'Upload product image'}
              </p>
              <p className="text-xs text-gray-500">
                PNG, JPG, GIF or WebP up to {maxSizeMB}MB
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Upload Button (when no image) */}
      {!hasImage && (
        <Button
          type="button"
          variant="outline"
          className="w-full h-11 border-2 border-gray-300 hover:border-blue-400 hover:bg-blue-50 transition-all duration-200"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading}
        >
          <Upload className="h-4 w-4 mr-2" />
          Choose Image File
        </Button>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Upload Info */}
      <div className="text-xs text-gray-600 space-y-1">
        <p>• Recommended: Square images work best</p>
        <p>• Maximum file size: {maxSizeMB}MB</p>
        <p>• Supported formats: JPEG, PNG, GIF, WebP</p>
      </div>
    </div>
  );
}