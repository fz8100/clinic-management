"use client";

import React from "react";
import UnifiedFileUpload, { FileUploadConfig, UploadedFile } from "@/components/UnifiedFileUpload";
import { 
  useGetPatientFilesQuery,
  useUploadPatientFileMutation,
  useDeletePatientFileMutation,
  PatientFile
} from "@/store/api/patientFilesApi";

interface OptimizedPatientFilesProps {
  patientId: string;
  className?: string;
  disabled?: boolean;
}

export default function OptimizedPatientFiles({
  patientId,
  className = "",
  disabled = false
}: OptimizedPatientFilesProps) {
  // RTK Query hooks
  const { data: filesData, isLoading } = useGetPatientFilesQuery(
    { patientId },
    { skip: !patientId }
  );
  const [uploadFile] = useUploadPatientFileMutation();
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

  const config: FileUploadConfig = {
    type: 'document',
    accept: 'image/*,.pdf,.doc,.docx,.txt,.csv,.xls,.xlsx',
    maxSizeMB: 2,
    multiple: true,
    categories,
    allowDelete: true
  };

  // Convert PatientFile to UploadedFile format
  const existingFiles: UploadedFile[] = filesData?.files?.map((file: PatientFile) => ({
    id: file.fileId,
    name: file.originalName,
    url: file.s3Url,
    type: file.mimetype,
    size: file.size,
    category: file.category,
    description: file.description
  })) || [];

  const handleUpload = async (files: File[], metadata: any) => {
    // Upload files one by one (the API might not support batch upload)
    for (const file of files) {
      await uploadFile({
        patientId,
        file,
        category: metadata.category,
        description: metadata.description,
        isPrivate: false
      }).unwrap();
    }
  };

  const handleDelete = async (fileId: string) => {
    await deleteFile({ patientId, fileId }).unwrap();
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
        <p className="text-muted-foreground">Loading files...</p>
      </div>
    );
  }

  return (
    <UnifiedFileUpload
      config={config}
      existingFiles={existingFiles}
      onUpload={handleUpload}
      onDelete={handleDelete}
      disabled={disabled}
      className={className}
      label="Patient Files"
      description="Upload and manage patient documents"
    />
  );
}