"use client";

import React, { useState, useRef, useCallback } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Upload, 
  X, 
  User, 
  FileText, 
  File, 
  Image as ImageIcon,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";

export interface FileUploadConfig {
  type: 'image' | 'document';
  accept: string;
  maxSizeMB: number;
  multiple?: boolean;
  categories?: Array<{ value: string; label: string }>;
  allowDelete?: boolean;
  circular?: boolean; // For profile images
}

export interface UploadedFile {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  category?: string;
  description?: string;
}

interface UnifiedFileUploadProps {
  config: FileUploadConfig;
  existingFiles?: UploadedFile[];
  currentImageUrl?: string; // For single image uploads
  onUpload: (files: File[], metadata?: any) => Promise<void>;
  onDelete?: (fileId: string) => Promise<void>;
  disabled?: boolean;
  className?: string;
  label?: string;
  description?: string;
  placeholder?: string;
  fallbackInitials?: string; // For image uploads
}

export default function UnifiedFileUpload({
  config,
  existingFiles = [],
  currentImageUrl,
  onUpload,
  onDelete,
  disabled = false,
  className = "",
  label,
  description,
  placeholder,
  fallbackInitials = "??"
}: UnifiedFileUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImageUrl || null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadMetadata, setUploadMetadata] = useState({
    category: config.categories?.[0]?.value || '',
    description: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const getFileIcon = useCallback((type: string) => {
    if (type.startsWith('image/')) {
      return <ImageIcon className="h-4 w-4" />;
    } else if (type === 'application/pdf') {
      return <FileText className="h-4 w-4" />;
    } else {
      return <File className="h-4 w-4" />;
    }
  }, []);

  const formatFileSize = useCallback((bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  const validateFile = useCallback((file: File): string | null => {
    // Check file type
    const acceptedTypes = config.accept.split(',').map(type => type.trim());
    const isValidType = acceptedTypes.some(type => {
      if (type.includes('*')) {
        const baseType = type.split('/')[0];
        return file.type.startsWith(baseType);
      }
      return file.type === type;
    });

    if (!isValidType) {
      return `Invalid file type. Accepted types: ${config.accept}`;
    }

    // Check file size
    const maxSizeBytes = config.maxSizeMB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return `File size must be less than ${config.maxSizeMB}MB`;
    }

    return null;
  }, [config.accept, config.maxSizeMB]);

  const handleFileSelect = useCallback(() => {
    if (disabled) return;
    fileInputRef.current?.click();
  }, [disabled]);

  const processFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    
    // Validate files
    for (const file of fileArray) {
      const error = validateFile(file);
      if (error) {
        toast.error(error);
        return;
      }
    }

    // For documents, require description
    if (config.type === 'document' && !uploadMetadata.description.trim()) {
      toast.error("Please provide a description for the file");
      return;
    }

    // Create preview for single image
    if (config.type === 'image' && !config.multiple && fileArray.length > 0) {
      const file = fileArray[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }

    setIsUploading(true);

    try {
      await onUpload(fileArray, uploadMetadata);
      
      // Reset form for documents
      if (config.type === 'document') {
        setUploadMetadata({
          category: config.categories?.[0]?.value || '',
          description: ''
        });
      }
      
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      toast.success(`${config.type === 'image' ? 'Image' : 'File'}${fileArray.length > 1 ? 's' : ''} uploaded successfully!`);

    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to upload file");
      
      // Revert preview on error for images
      if (config.type === 'image') {
        setPreviewUrl(currentImageUrl || null);
      }
    } finally {
      setIsUploading(false);
    }
  }, [config, uploadMetadata, onUpload, validateFile, toast, currentImageUrl]);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    await processFiles(files);
  }, [processFiles]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (disabled) return;
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await processFiles(files);
    }
  }, [processFiles, disabled]);

  const handleRemove = useCallback(async (fileId: string) => {
    if (!onDelete || isUploading || disabled) return;

    if (!confirm("Are you sure you want to remove this file?")) return;

    try {
      await onDelete(fileId);
      
      if (config.type === 'image' && !config.multiple) {
        setPreviewUrl(null);
      }
      
      toast.success("File removed successfully");
    } catch (error) {
      console.error('Delete error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to remove file");
    }
  }, [onDelete, isUploading, disabled, config, toast]);

  // Single image upload UI
  if (config.type === 'image' && !config.multiple) {
    return (
      <div className={cn("space-y-4", className)}>
        {label && <Label>{label}</Label>}
        
        <div className="flex flex-col items-center space-y-4">
          <div className="relative">
            {previewUrl ? (
              <div className="relative">
                <Image
                  src={previewUrl}
                  alt="Preview"
                  width={128}
                  height={128}
                  className={cn(
                    "object-cover border-2 border-border",
                    config.circular ? "w-32 h-32 rounded-full" : "w-32 h-32 rounded-lg"
                  )}
                  onError={(e) => {
                    // Silently handle image loading errors by hiding the image
                    const img = e.target as HTMLImageElement;
                    img.style.display = 'none';
                    // Reset preview URL to show fallback
                    setPreviewUrl(null);
                  }}
                  onLoad={() => {
                    // Ensure image is visible on successful load
                    const img = document.querySelector('img[alt="Preview"]') as HTMLImageElement;
                    if (img) img.style.display = 'block';
                  }}
                />
                {!isUploading && config.allowDelete && !disabled && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                    onClick={() => handleRemove('current')}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ) : (
              <div className={cn(
                "w-32 h-32 bg-muted border-2 border-border flex items-center justify-center",
                config.circular ? "rounded-full" : "rounded-lg"
              )}>
                {fallbackInitials !== "??" ? (
                  <span className="text-muted-foreground font-semibold text-lg">
                    {fallbackInitials.toUpperCase()}
                  </span>
                ) : (
                  <User className="h-16 w-16 text-muted-foreground" />
                )}
              </div>
            )}
            
            {isUploading && (
              <div className={cn(
                "absolute inset-0 bg-black/50 flex items-center justify-center",
                config.circular ? "rounded-full" : "rounded-lg"
              )}>
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleFileSelect}
            disabled={isUploading || disabled}
            className="w-full"
          >
            <Upload className="h-4 w-4 mr-2" />
            {isUploading ? 'Uploading...' : 'Choose Image'}
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept={config.accept}
            className="hidden"
            onChange={handleFileChange}
            disabled={disabled}
          />

          <p className="text-xs text-muted-foreground text-center">
            Max size: {config.maxSizeMB}MB
          </p>
        </div>
      </div>
    );
  }

  // Multi-file or document upload UI
  return (
    <div className={cn("space-y-4", className)}>
      {label && <Label>{label}</Label>}
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      
      {/* Upload form for documents */}
      {config.type === 'document' && (
        <div className="p-4 border rounded-lg space-y-4">
          <h4 className="font-medium">Upload New File</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {config.categories && (
              <div>
                <Label>Category</Label>
                <Select
                  value={uploadMetadata.category}
                  onValueChange={(value) => setUploadMetadata(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {config.categories.map(category => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            <div>
              <Label>Description *</Label>
              <Input
                value={uploadMetadata.description}
                onChange={(e) => setUploadMetadata(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Brief description of the file"
              />
            </div>
          </div>
        </div>
      )}

      {/* Drag and drop area */}
      <div
        className={cn(
          "border-2 border-dashed rounded-lg p-6 text-center transition-colors",
          dragActive ? "border-primary bg-primary/5" : "border-border",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-primary/50"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleFileSelect}
      >
        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm font-medium">
          {dragActive ? "Drop files here" : "Click to upload or drag and drop"}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {config.accept} • Max {config.maxSizeMB}MB {config.multiple ? "per file" : ""}
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={config.accept}
        multiple={config.multiple}
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled}
      />

      {/* Files list */}
      {existingFiles.length > 0 && (
        <div className="space-y-3">
          <h4 className="font-medium">Uploaded Files</h4>
          {existingFiles.map((file) => (
            <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3 flex-1">
                {getFileIcon(file.type)}
                <div className="min-w-0 flex-1">
                  <h5 className="font-medium truncate">{file.name}</h5>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    {file.category && (
                      <>
                        <span className="capitalize">{file.category}</span>
                        <span>•</span>
                      </>
                    )}
                    <span>{formatFileSize(file.size)}</span>
                  </div>
                  {file.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                      {file.description}
                    </p>
                  )}
                </div>
              </div>
              
              {config.allowDelete && onDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemove(file.id)}
                  title="Delete"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}