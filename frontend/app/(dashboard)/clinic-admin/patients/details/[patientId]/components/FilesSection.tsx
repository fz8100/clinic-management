"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import OptimizedPatientFiles from "@/components/OptimizedPatientFiles";

interface FilesSectionProps {
  patient: any;
}

export default function FilesSection({ patient }: FilesSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Patient Files</CardTitle>
        <CardDescription>Upload and manage patient documents</CardDescription>
      </CardHeader>
      <CardContent>
        <OptimizedPatientFiles
          patientId={patient.patientId}
        />
      </CardContent>
    </Card>
  );
}