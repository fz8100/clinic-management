"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SOAPFormRenderer } from '@/components/soap/SOAPFormRenderer';
import { 
  useGetSOAPTemplatesQuery,
  SOAPTemplate 
} from '@/store/api/soapTemplatesApi';
import { useGetUserPreferencesQuery } from '@/store/api/userPreferencesApi';
import { 
  useCreateSOAPNoteMutation,
  useUpdateSOAPNoteMutation,
  useFinalizeSOAPNoteMutation,
  SOAPNote 
} from '@/store/api/soapNotesApi';
import { useAppSelector } from '@/hooks/redux';
import { selectCurrentUser } from '@/store/slices/authSlice';
import { useToast } from '@/hooks/useToast';
import { 
  FileText, 
  Plus, 
  Search, 
  Filter,
  Calendar,
  User,
  Settings,
  Eye,
  Lock
} from 'lucide-react';
import Link from 'next/link';

export default function SOAPNotesPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<SOAPTemplate | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  
  const user = useAppSelector(selectCurrentUser);
  const { toast } = useToast();

  // API hooks
  const { data: templatesData, isLoading: isLoadingTemplates } = useGetSOAPTemplatesQuery({ scope: 'user' });
  const { data: preferencesData } = useGetUserPreferencesQuery();
  const [createSOAPNote, { isLoading: isCreating }] = useCreateSOAPNoteMutation();
  const [updateSOAPNote, { isLoading: isUpdating }] = useUpdateSOAPNoteMutation();
  const [finalizeSOAPNote, { isLoading: isFinalizing }] = useFinalizeSOAPNoteMutation();

  const templates = templatesData?.templates || [];
  const defaultTemplate = templates.find(t => t.templateId === preferencesData?.preferences?.defaultSOAPTemplate);

  const handleCreateNewNote = () => {
    if (defaultTemplate) {
      setSelectedTemplate(defaultTemplate);
    } else if (templates.length === 1) {
      setSelectedTemplate(templates[0]);
    } else if (templates.length > 1) {
      // Show template selection modal or dropdown
      setSelectedTemplate(templates[0]); // For now, just select the first one
    } else {
      toast.error("No Templates Available", "Please create a SOAP template in Settings before creating notes.");
    }
  };

  const handleSaveNote = async (data: { soapData: any; bodyChartData?: any }) => {
    if (!selectedTemplate || !user) return;

    try {
      await createSOAPNote({
        patientId: 'demo-patient-id', // This would come from the selected patient
        templateId: selectedTemplate.templateId,
        soapData: data.soapData,
        bodyChartData: data.bodyChartData,
        finalized: false
      }).unwrap();
      
      toast.success("Success", "SOAP note saved as draft");
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to save SOAP note");
    }
  };

  const handleFinalizeNote = async (data: { soapData: any; bodyChartData?: any }) => {
    if (!selectedTemplate || !user) return;

    try {
      await createSOAPNote({
        patientId: 'demo-patient-id', // This would come from the selected patient
        templateId: selectedTemplate.templateId,
        soapData: data.soapData,
        bodyChartData: data.bodyChartData,
        finalized: true
      }).unwrap();
      
      toast.success("Success", "SOAP note has been finalized");
      
      setSelectedTemplate(null);
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to finalize SOAP note");
    }
  };

  if (selectedTemplate) {
    return (
      <div className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => setSelectedTemplate(null)}
            className="mb-4"
          >
            ← Back to SOAP Notes
          </Button>
        </div>
        
        <SOAPFormRenderer
          template={selectedTemplate}
          onSave={handleSaveNote}
          onFinalize={handleFinalizeNote}
          isLoading={isCreating || isUpdating || isFinalizing}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <FileText className="h-8 w-8 text-blue-600" />
              SOAP Notes
            </h1>
            <p className="text-gray-600 mt-2">
              Create and manage structured SOAP documentation
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" asChild>
              <Link href="/settings/soap-templates">
                <Settings className="h-4 w-4 mr-2" />
                Manage Templates
              </Link>
            </Button>
            <Button onClick={handleCreateNewNote} disabled={isLoadingTemplates || templates.length === 0}>
              <Plus className="h-4 w-4 mr-2" />
              New SOAP Note
            </Button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <FileText className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-600">Total Notes</p>
                <p className="text-2xl font-bold">0</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Eye className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-600">Draft Notes</p>
                <p className="text-2xl font-bold">0</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Lock className="h-8 w-8 text-purple-600 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-600">Finalized</p>
                <p className="text-2xl font-bold">0</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <User className="h-8 w-8 text-orange-600 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-600">Templates</p>
                <p className="text-2xl font-bold">{templates.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Templates Available */}
      {templates.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Available Templates</CardTitle>
            <CardDescription>
              Choose a template to create a new SOAP note
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates
                .filter(template => template.isActive)
                .map((template) => {
                  const isDefault = template.templateId === preferencesData?.preferences?.defaultSOAPTemplate;
                  const totalQuestions = template.sections ? Object.values(template.sections).reduce(
                    (total, section) => total + (section.questions?.length || 0),
                    0
                  ) : 0;

                  return (
                    <Card 
                      key={template.templateId} 
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => setSelectedTemplate(template)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="font-semibold text-lg">{template.templateName}</h3>
                          {isDefault && (
                            <Badge variant="default" className="text-xs">
                              Default
                            </Badge>
                          )}
                        </div>
                        
                        {template.description && (
                          <p className="text-sm text-gray-600 mb-3">
                            {template.description}
                          </p>
                        )}
                        
                        <div className="flex items-center justify-between text-sm text-gray-500">
                          <span>{totalQuestions} questions</span>
                          {template.bodyChartConfig?.enabled && (
                            <Badge variant="outline" className="text-xs">
                              Body Chart
                            </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {templates.length === 0 && !isLoadingTemplates && (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No SOAP Templates Available</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              You need to create SOAP templates before you can start documenting patient encounters. 
              Templates help standardize your documentation process.
            </p>
            <Button asChild>
              <Link href="/settings/soap-templates/create">
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Template
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Recent Notes Section - For future implementation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Recent SOAP Notes
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="finalized">Finalized</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-lg font-medium mb-2">No SOAP notes yet</p>
            <p>Your recent SOAP notes will appear here once you start creating them.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}