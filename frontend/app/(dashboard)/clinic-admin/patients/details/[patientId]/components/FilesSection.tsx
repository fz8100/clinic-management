"use client";

import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Folder,
  Upload,
  Download,
  Trash2,
  Eye,
  FileText,
  Image,
  File,
} from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { 
  useGetPatientFilesQuery,
  useUploadPatientFileMutation,
  useDownloadPatientFileMutation,
  useDeletePatientFileMutation
} from "@/store/api/patientFilesApi";

interface PatientFile {
  fileId: string;
  originalName: string;
  filename: string;
  mimetype: string;
  size: number;
  description: string;
  category: string;
  uploadedAt: string;
  uploadedBy: string;
  uploadedByName: string;
}

interface FilesSectionProps {
  patient: any;
}

export default function FilesSection({ patient }: FilesSectionProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    description: '',
    category: 'general'
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Use the patient files API
  const { data: filesData, isLoading } = useGetPatientFilesQuery(
    { patientId: patient.patientId },
    { skip: !patient?.patientId }
  );
  const [uploadFile, { isLoading: isUploadingAPI }] = useUploadPatientFileMutation();
  const [downloadFile] = useDownloadPatientFileMutation();
  const [deleteFile] = useDeletePatientFileMutation();

  const categories = [
    { value: 'general', label: 'General' },
    { value: 'medical', label: 'Medical Records' },
    { value: 'lab', label: 'Lab Results' },
    { value: 'xray', label: 'X-Ray/Imaging' },
    { value: 'insurance', label: 'Insurance' },
    { value: 'consent', label: 'Consent Forms' },
    { value: 'other', label: 'Other' }
  ];

  const getFileIcon = (mimetype: string) => {
    if (mimetype.startsWith('image/')) {
      return <Image className="h-4 w-4" />;
    } else if (mimetype === 'application/pdf') {
      return <FileText className="h-4 w-4" />;
    } else {
      return <File className="h-4 w-4" />;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file size (2MB limit)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("File size must be less than 2MB");
      return;
    }

    // Check if description is provided
    if (!uploadForm.description.trim()) {
      toast.error("Please provide a description for the file");
      return;
    }

    setIsUploading(true);

    try {
      await uploadFile({
        patientId: patient.patientId,
        file,
        category: uploadForm.category as any,
        description: uploadForm.description,
        isPrivate: false
      }).unwrap();
      
      // Reset form
      setUploadForm({
        description: '',
        category: 'general'
      });
      
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      toast.success("File uploaded successfully");

    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.data?.error || "Failed to upload file");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (file: PatientFile) => {
    try {
      const result = await downloadFile({
        patientId: patient.patientId,
        fileId: file.fileId
      }).unwrap();
      
      // Open download URL in new tab
      window.open(result.downloadUrl, '_blank');
      
    } catch (error: any) {
      console.error('Download error:', error);
      toast.error(error.data?.error || "Failed to download file");
    }
  };

  const handleDelete = async (file: PatientFile) => {
    if (!confirm(`Are you sure you want to delete "${file.originalName}"?`)) {
      return;
    }

    try {
      await deleteFile({
        patientId: patient.patientId,
        fileId: file.fileId
      }).unwrap();

      toast.success("File deleted successfully");

    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error(error.data?.error || "Failed to delete file");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Patient Files</CardTitle>
        <CardDescription>Upload and manage patient documents</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Upload Form */}
        <div className="p-4 border rounded-lg space-y-4">
          <h4 className="font-medium">Upload New File</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Category</Label>
              <Select
                value={uploadForm.category}
                onValueChange={(value) => setUploadForm(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(category => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Description *</Label>
              <Input
                value={uploadForm.description}
                onChange={(e) => setUploadForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Brief description of the file"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleFileSelect}
              disabled={isUploading || isUploadingAPI || !uploadForm.description.trim()}
              className="flex-1"
            >
              <Upload className="h-4 w-4 mr-2" />
              {isUploading || isUploadingAPI ? 'Uploading...' : 'Select File'}
            </Button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileChange}
            accept="image/*,.pdf,.doc,.docx,.txt,.csv,.xls,.xlsx"
          />

          <p className="text-xs text-muted-foreground">
            Supported formats: Images, PDF, Word documents, text files, spreadsheets. Max size: 2MB
          </p>
        </div>

        {/* Files List */}
        {isLoading ? (
          <div className="text-center py-8">
            <Upload className="h-8 w-8 animate-spin mx-auto mb-2" />
            <p className="text-muted-foreground">Loading files...</p>
          </div>
        ) : !filesData?.files || filesData.files.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Folder className="h-8 w-8 mx-auto mb-2" />
            <p>No files uploaded yet.</p>
            <p className="text-xs">Upload files to start building the patient&apos;s document library.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filesData.files.map((file) => (
              <div key={file.fileId} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3 flex-1">
                  {getFileIcon(file.mimetype)}
                  <div className="min-w-0 flex-1">
                    <h5 className="font-medium truncate">{file.originalName}</h5>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="capitalize">{file.category}</span>
                      <span>•</span>
                      <span>{formatFileSize(file.size)}</span>
                      <span>•</span>
                      <span>Uploaded by {file.uploadedByName}</span>
                    </div>
                    {file.description && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                        {file.description}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDownload(file)}
                    title="Download"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(file)}
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}