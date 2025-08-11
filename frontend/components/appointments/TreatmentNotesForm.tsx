"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  useGetAppointmentTreatmentNoteQuery, 
  useCreateTreatmentNoteMutation, 
  useUpdateTreatmentNoteMutation,
  type TreatmentNote,
  type CreateTreatmentNoteRequest,
  type UpdateTreatmentNoteRequest
} from "@/store/api/treatmentNotesApi";
import { useToast } from "@/hooks/useToast";
import {
  FileText,
  Save,
  Edit3,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

interface TreatmentNotesFormProps {
  appointmentId: string;
  patientId: string;
  canEdit?: boolean;
  onNoteSaved?: () => void;
}

export function TreatmentNotesForm({ 
  appointmentId, 
  patientId, 
  canEdit = true, 
  onNoteSaved 
}: TreatmentNotesFormProps) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    content: "",
    category: "treatment" as const,
  });

  // Fetch existing treatment note for this appointment
  const { 
    data: noteData, 
    isLoading, 
    error,
    refetch
  } = useGetAppointmentTreatmentNoteQuery(appointmentId);

  // Mutations
  const [createNote, { isLoading: isCreating }] = useCreateTreatmentNoteMutation();
  const [updateNote, { isLoading: isUpdating }] = useUpdateTreatmentNoteMutation();

  const existingNote = noteData?.note;
  const hasNote = noteData?.hasNote || false;

  // Initialize form data when note is loaded
  useEffect(() => {
    if (existingNote) {
      setFormData({
        content: existingNote.content,
        category: existingNote.category,
      });
    }
  }, [existingNote]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.content.trim()) {
      toast.error("Error", "Treatment notes content is required");
      return;
    }

    try {
      if (hasNote && existingNote) {
        // Update existing note
        const updateData: UpdateTreatmentNoteRequest = {
          content: formData.content.trim(),
          category: formData.category,
        };

        await updateNote({
          patientId,
          noteId: existingNote.noteId,
          data: updateData,
        }).unwrap();

        toast.success("Success", "Treatment notes updated successfully");
      } else {
        // Create new note
        const createData: CreateTreatmentNoteRequest = {
          patientId,
          appointmentId,
          content: formData.content.trim(),
          category: formData.category,
        };

        await createNote(createData).unwrap();

        toast.success("Success", "Treatment notes created successfully");
      }

      setIsEditing(false);
      refetch();
      onNoteSaved?.();
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to save treatment notes");
    }
  };

  const handleCancel = () => {
    if (existingNote) {
      setFormData({
        content: existingNote.content,
        category: existingNote.category,
      });
    } else {
      setFormData({
        content: "",
        category: "treatment",
      });
    }
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Treatment Notes</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Treatment Notes</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Failed to load treatment notes. Please try again.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FileText className="h-5 w-5 text-blue-600" />
            <span>Treatment Notes</span>
            {hasNote && (
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                <CheckCircle className="h-3 w-3 mr-1" />
                Saved
              </Badge>
            )}
          </div>
          {canEdit && hasNote && !isEditing && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              <Edit3 className="h-4 w-4 mr-2" />
              Edit
            </Button>
          )}
        </CardTitle>
        <CardDescription>
          Add clinical notes and treatment details for this appointment. 
          These notes will be visible to the patient in their dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!hasNote || isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Category
              </label>
              <Select
                value={formData.category}
                onValueChange={(value: any) => setFormData(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="consultation">Consultation</SelectItem>
                  <SelectItem value="diagnosis">Diagnosis</SelectItem>
                  <SelectItem value="treatment">Treatment</SelectItem>
                  <SelectItem value="medication">Medication</SelectItem>
                  <SelectItem value="procedure">Procedure</SelectItem>
                  <SelectItem value="follow-up">Follow-up</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Treatment Notes
              </label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                placeholder="Enter treatment notes, observations, recommendations..."
                rows={6}
                className="resize-none"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Maximum 5000 characters. These notes will be shared with the patient.
              </p>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t">
              {isEditing && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={isCreating || isUpdating}
                >
                  Cancel
                </Button>
              )}
              <Button
                type="submit"
                disabled={isCreating || isUpdating}
                className="flex items-center space-x-2"
              >
                <Save className="h-4 w-4" />
                <span>{isCreating || isUpdating ? 'Saving...' : 'Save Notes'}</span>
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="capitalize">
                {existingNote?.category.replace('-', ' ')}
              </Badge>
              <span className="text-sm text-gray-500">
                {existingNote?.createdByName} • {new Date(existingNote?.date || '').toLocaleDateString()}
              </span>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg border">
              <p className="text-gray-900 whitespace-pre-wrap leading-relaxed">
                {existingNote?.content}
              </p>
            </div>
            <div className="text-xs text-gray-500">
              Created: {new Date(existingNote?.createdAt || '').toLocaleString()}
              {existingNote?.updatedAt !== existingNote?.createdAt && (
                <span> • Updated: {new Date(existingNote?.updatedAt || '').toLocaleString()}</span>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}