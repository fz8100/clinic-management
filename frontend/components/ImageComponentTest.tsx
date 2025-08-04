"use client";

import React from "react";
import StaffImageCell from "./StaffImageCell";
import PatientImageCell from "./PatientImageCell";
import ImageDisplay from "./ImageDisplay";

export default function ImageComponentTest() {
  return (
    <div className="p-8 space-y-8">
      <h1 className="text-2xl font-bold">Image Component Test</h1>
      
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Staff Image Cell</h2>
        <StaffImageCell
          userId="test-staff-id"
          firstName="John"
          lastName="Doe"
          size={64}
        />
      </div>
      
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Patient Image Cell</h2>
        <PatientImageCell
          patientId="test-patient-id"
          firstName="Jane"
          lastName="Smith"
          size={64}
        />
      </div>
      
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Image Display with Fallback</h2>
        <ImageDisplay
          imageUrl=""
          alt="Test image"
          fallbackInitials="AB"
          size={64}
        />
      </div>
      
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Image Display with User Icon Fallback</h2>
        <ImageDisplay
          imageUrl=""
          alt="Test image with user icon"
          fallbackInitials="??"
          size={64}
        />
      </div>
    </div>
  );
}