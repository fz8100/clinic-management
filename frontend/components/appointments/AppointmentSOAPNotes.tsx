"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SOAPFormRenderer } from '@/components/soap/SOAPFormRenderer';
import { 
  useGetSOAPTemplatesQuery,
  useGetSOAPTemplateQuery,
  SOAPTemplate 
} from '@/store/api/soapTemplatesApi';
import { useGetUserPreferencesQuery } from '@/store/api/userPreferencesApi';
import { 
  useGetAppointmentSOAPNotesQuery,
  useCreateSOAPNoteMutation,
  useUpdateSOAPNoteMutation,
  useFinalizeSOAPNoteMutation,
  SOAPNote 
} from '@/store/api/soapNotesApi';
import { useAppSelector } from '@/hooks/redux';
import { selectCurrentUser, selectUserRole } from '@/store/slices/authSlice';
import { useToast } from '@/hooks/useToast';
import { 
  FileText, 
  Plus, 
  Eye,
  Lock,
  Edit,
  Calendar,
  User,
  Stethoscope,
  AlertCircle
} from 'lucide-react';

interface AppointmentSOAPNotesProps {
  appointmentId: string;
  patientId: string;
  isCompleted?: boolean;
  canEdit?: boolean;
}

export const AppointmentSOAPNotes: React.FC<AppointmentSOAPNotesProps> = ({
  appointmentId,
  patientId,
  isCompleted = false,
  canEdit = true
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<SOAPTemplate | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState<SOAPNote | null>(null);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  
  const user = useAppSelector(selectCurrentUser);
  const userRole = useAppSelector(selectUserRole);
  const { toast } = useToast();

  // API hooks - Fix scope to clinic for staff access to all templates
  const { data: templatesData, isLoading: isLoadingTemplates } = useGetSOAPTemplatesQuery({ 
    scope: userRole === 'staff' ? 'clinic' : 'user'
  });
  const { data: preferencesData } = useGetUserPreferencesQuery();
  const { data: selectedTemplateData, isLoading: isLoadingSelectedTemplate } = useGetSOAPTemplateQuery(
    selectedTemplateId!, 
    { skip: !selectedTemplateId }
  );
  const { data: soapNotesData, isLoading: isLoadingNotes } = useGetAppointmentSOAPNotesQuery(appointmentId);
  const [createSOAPNote, { isLoading: isCreating }] = useCreateSOAPNoteMutation();
  const [updateSOAPNote, { isLoading: isUpdating }] = useUpdateSOAPNoteMutation();
  const [finalizeSOAPNote, { isLoading: isFinalizing }] = useFinalizeSOAPNoteMutation();

  const templates = templatesData?.templates || [];
  const soapNotes = soapNotesData?.soapNotes || [];
  const defaultTemplate = templates.find(t => t.templateId === preferencesData?.preferences?.defaultSOAPTemplate);
  const fullSelectedTemplate = selectedTemplateData?.template;

  const handleCreateNewNote = () => {
    if (defaultTemplate) {
      setSelectedTemplateId(defaultTemplate.templateId);
    } else if (templates.length === 1) {
      setSelectedTemplateId(templates[0].templateId);
    } else if (templates.length > 1) {
      setShowTemplateSelector(true);
    } else {
      toast.warning("No Templates Available", "Please create a SOAP template in Settings before creating notes.");
    }
  };

  const handleTemplateSelection = (templateId: string) => {
    const template = templates.find(t => t.templateId === templateId);
    if (template) {
      setSelectedTemplateId(templateId);
      setShowTemplateSelector(false);
    }
  };

  const handleSaveNote = async (data: { soapData: any; bodyChartData?: any }) => {
    if (!fullSelectedTemplate || !user) return;

    try {
      if (editingNote) {
        await updateSOAPNote({
          noteId: editingNote.noteId,
          data: {
            soapData: data.soapData,
            bodyChartData: data.bodyChartData
          }
        }).unwrap();
        
        toast.success("Success", "SOAP note updated successfully");
      } else {
        await createSOAPNote({
          patientId,
          appointmentId,
          templateId: fullSelectedTemplate.templateId,
          soapData: data.soapData,
          bodyChartData: data.bodyChartData,
          finalized: false
        }).unwrap();
        
        toast.success("Success", "SOAP note saved as draft");
      }
      
      setSelectedTemplateId(null);
      setEditingNote(null);
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to save SOAP note");
    }
  };

  const handleFinalizeNote = async (data: { soapData: any; bodyChartData?: any }) => {
    if (!fullSelectedTemplate || !user) return;

    try {
      if (editingNote && !editingNote.finalized) {
        // Update first then finalize
        await updateSOAPNote({
          noteId: editingNote.noteId,
          data: {
            soapData: data.soapData,
            bodyChartData: data.bodyChartData
          }
        }).unwrap();

        await finalizeSOAPNote(editingNote.noteId).unwrap();
      } else {
        // Create and finalize in one go
        await createSOAPNote({
          patientId,
          appointmentId,
          templateId: fullSelectedTemplate.templateId,
          soapData: data.soapData,
          bodyChartData: data.bodyChartData,
          finalized: true
        }).unwrap();
      }
      
      toast.success("Success", "SOAP note has been finalized");
      
      setSelectedTemplateId(null);
      setEditingNote(null);
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to finalize SOAP note");
    }
  };

  const handleEditNote = (note: SOAPNote) => {
    const template = templates.find(t => t.templateId === note.templateId);
    if (template) {
      setSelectedTemplateId(note.templateId);
      setEditingNote(note);
    } else {
      toast.error("Template Not Found", "The template for this note is no longer available.");
    }
  };

  const handleViewNote = (note: SOAPNote) => {
    const template = templates.find(t => t.templateId === note.templateId);
    if (template) {
      setSelectedTemplateId(note.templateId);
      setEditingNote(note);
    }
  };

  const getStatusColor = (note: SOAPNote) => {
    if (note.finalized) return 'bg-green-100 text-green-700';
    return 'bg-yellow-100 text-yellow-700';
  };

  // Show loading state while fetching template details
  if (selectedTemplateId && isLoadingSelectedTemplate) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-blue-600" />
            Loading Template...
          </h3>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedTemplateId(null);
              setEditingNote(null);
            }}
          >
            Back to Notes
          </Button>
        </div>
        
        <div className="text-center py-6">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto mb-2" />
          <p className="text-sm text-gray-500">Loading template details...</p>
        </div>
      </div>
    );
  }

  // If editing/creating a note, show the form (only when we have full template data)
  if (selectedTemplateId && fullSelectedTemplate) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-blue-600" />
            {editingNote ? (editingNote.finalized ? 'View SOAP Note' : 'Edit SOAP Note') : 'Create SOAP Note'}
          </h3>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedTemplateId(null);
              setEditingNote(null);
            }}
          >
            Back to Notes
          </Button>
        </div>
        
        <SOAPFormRenderer
          template={fullSelectedTemplate}
          initialData={editingNote ? {
            soapData: editingNote.soapData,
            bodyChartData: editingNote.bodyChartData
          } : undefined}
          onSave={handleSaveNote}
          onFinalize={editingNote?.finalized ? undefined : handleFinalizeNote}
          isFinalized={editingNote?.finalized}
          isLoading={isCreating || isUpdating || isFinalizing}
        />
      </div>
    );
  }

  // Template selector modal
  if (showTemplateSelector) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Select SOAP Template</CardTitle>
            <CardDescription>
              Choose a template for this SOAP note
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              {templates
                .filter(t => t.isActive)
                .map((template) => {
                  const isDefault = template.templateId === preferencesData?.preferences?.defaultSOAPTemplate;
                  // Use questionCount from API response instead of calculating from sections (which are not included in list response)
                  const totalQuestions = (template as any).questionCount || 0;

                  return (
                    <div
                      key={template.templateId}
                      className="p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                      onClick={() => handleTemplateSelection(template.templateId)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-medium">{template.templateName}</h4>
                            {isDefault && (
                              <Badge variant="default" className="text-xs">Default</Badge>
                            )}
                          </div>
                          {template.description && (
                            <p className="text-sm text-gray-600 mb-2">
                              {template.description}
                            </p>
                          )}
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span>{totalQuestions} questions</span>
                            {(template as any).hasBodyChart && (
                              <Badge variant="outline" className="text-xs">
                                Body Chart
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          Select
                        </Button>
                      </div>
                    </div>
                  );
                })}
            </div>
            
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setShowTemplateSelector(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            SOAP Notes
          </div>
          {canEdit && !isCompleted && (
            <Button 
              onClick={handleCreateNewNote} 
              disabled={isLoadingTemplates || templates.length === 0}
              size="sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Note
            </Button>
          )}
        </CardTitle>
        <CardDescription>
          Structured documentation for this appointment
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoadingNotes ? (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto mb-2" />
            <p className="text-sm text-gray-500">Loading SOAP notes...</p>
          </div>
        ) : soapNotes.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            {canEdit && !isCompleted ? (
              <>
                <FileText className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm mb-3">No SOAP notes for this appointment yet</p>
                {templates.length > 0 ? (
                  <Button onClick={handleCreateNewNote} variant="outline" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Note
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      No SOAP templates available
                    </p>
                    <Button asChild variant="outline" size="sm">
                      <a href="/settings/soap-templates">
                        Create Templates
                      </a>
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <>
                <FileText className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm">No SOAP documentation for this appointment</p>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {soapNotes.map((note) => (
              <div key={note.noteId} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-medium">{note.templateName}</h4>
                      <Badge className={getStatusColor(note)}>
                        {note.finalized ? 'Finalized' : 'Draft'}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div className="flex items-center gap-2">
                        <User className="h-3 w-3" />
                        <span>By {note.createdByName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3 w-3" />
                        <span>
                          {new Date(note.createdAt).toLocaleDateString()} at{' '}
                          {new Date(note.createdAt).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      {note.finalizedAt && (
                        <div className="flex items-center gap-2">
                          <Lock className="h-3 w-3" />
                          <span>
                            Finalized on {new Date(note.finalizedAt).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewNote(note)}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      View
                    </Button>
                    
                    {canEdit && !note.finalized && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditNote(note)}
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};