"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SOAPTemplateBuilder } from '@/components/soap/SOAPTemplateBuilder';
import { SOAPFormRenderer } from '@/components/soap/SOAPFormRenderer';
import {
  useGetSOAPTemplatesQuery,
  useCreateSOAPTemplateMutation,
  useUpdateSOAPTemplateMutation,
  useDeleteSOAPTemplateMutation,
  useDuplicateSOAPTemplateMutation,
  SOAPTemplate
} from '@/store/api/soapTemplatesApi';
import {
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesMutation
} from '@/store/api/userPreferencesApi';
import { useAppSelector } from '@/hooks/redux';
import { selectUserRole, selectIsAuthenticated } from '@/store/slices/authSlice';
import {
  Plus,
  FileText,
  Settings,
  Eye,
  Edit,
  Trash2,
  Copy,
  Star,
  Users,
  User
} from 'lucide-react';
import { useToast } from '@/hooks/useToast';

export const SOAPSettings: React.FC = () => {
  const userRole = useAppSelector(selectUserRole);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  
  const [activeTab, setActiveTab] = useState('templates');
  const [editingTemplate, setEditingTemplate] = useState<SOAPTemplate | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<SOAPTemplate | null>(null);
  const [templatesScope, setTemplatesScope] = useState<'user' | 'clinic'>(userRole === 'staff' ? 'clinic' : 'user');
  const { toast } = useToast();

  // API hooks
  const { data: templatesData, isLoading: isLoadingTemplates } = useGetSOAPTemplatesQuery({ scope: templatesScope });
  const { data: preferencesData, isLoading: isLoadingPreferences } = useGetUserPreferencesQuery();
  const [createTemplate, { isLoading: isCreating }] = useCreateSOAPTemplateMutation();
  const [updateTemplate, { isLoading: isUpdating }] = useUpdateSOAPTemplateMutation();
  const [deleteTemplate, { isLoading: isDeleting }] = useDeleteSOAPTemplateMutation();
  const [duplicateTemplate, { isLoading: isDuplicating }] = useDuplicateSOAPTemplateMutation();
  const [updatePreferences, { isLoading: isUpdatingPreferences }] = useUpdateUserPreferencesMutation();

  const templates = templatesData?.templates || [];
  const userPreferences = preferencesData?.preferences;
  const canManageClinicTemplates = userRole === 'super_admin' || userRole === 'clinic_admin' || userRole === 'staff';

  const handleCreateTemplate = async (templateData: any) => {
    try {
      await createTemplate(templateData).unwrap();
      setShowBuilder(false);
      setEditingTemplate(null);
      toast.success("Success", "SOAP template created successfully");
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to create template");
    }
  };

  const handleUpdateTemplate = async (templateData: any) => {
    if (!editingTemplate) return;

    try {
      await updateTemplate({
        templateId: editingTemplate.templateId,
        data: templateData
      }).unwrap();
      setShowBuilder(false);
      setEditingTemplate(null);
      toast.success("Success", "SOAP template updated successfully");
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to update template");
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (!confirm('Are you sure you want to delete this template? This action cannot be undone.')) {
      return;
    }

    try {
      await deleteTemplate(templateId).unwrap();
      toast.success("Success", "SOAP template deleted successfully");
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to delete template");
    }
  };

  const handleDuplicateTemplate = async (templateId: string, templateName: string) => {
    const newName = prompt(`Enter a name for the duplicated template:`, `Copy of ${templateName}`);
    if (!newName) return;

    try {
      await duplicateTemplate({
        templateId,
        templateName: newName
      }).unwrap();
      toast.success("Success", "SOAP template duplicated successfully");
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to duplicate template");
    }
  };

  const handleSetDefaultTemplate = async (templateId: string | null) => {
    try {
      await updatePreferences({
        defaultSOAPTemplate: templateId || undefined
      }).unwrap();
      toast.success("Success", templateId ? "Default template set successfully" : "Default template cleared");
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to update default template");
    }
  };

  const renderTemplateCard = (template: SOAPTemplate) => {
    const isDefault = userPreferences?.defaultSOAPTemplate === template.templateId;
    const isOwner = template.createdBy === userPreferences?.defaultSOAPTemplate; // This should be the current user ID
    const canEdit = userRole !== 'staff' || isOwner;
    const canDelete = userRole !== 'staff' || isOwner;

    // Use pre-calculated questionCount from API instead of calculating from sections
    // (sections are not included in list view for performance)
    const totalQuestions = template.questionCount || 0;

    return (
      <Card key={template.templateId} className="relative">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <CardTitle className="text-lg">{template.templateName}</CardTitle>
                {isDefault && (
                  <Badge variant="default" className="flex items-center gap-1">
                    <Star className="h-3 w-3" />
                    Default
                  </Badge>
                )}
                {!template.isActive && (
                  <Badge variant="secondary">Inactive</Badge>
                )}
              </div>
              {template.description && (
                <CardDescription className="mb-3">
                  {template.description}
                </CardDescription>
              )}
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <FileText className="h-3 w-3" />
                  {totalQuestions} questions
                </div>
                {template.hasBodyChart && (
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    Body chart
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {template.createdByName}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewTemplate(template)}
              >
                <Eye className="h-3 w-3 mr-1" />
                Preview
              </Button>
              <div className="flex gap-1">
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingTemplate(template);
                      setShowBuilder(true);
                    }}
                  >
                    <Edit className="h-3 w-3" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDuplicateTemplate(template.templateId, template.templateName)}
                  disabled={isDuplicating}
                >
                  <Copy className="h-3 w-3" />
                </Button>
                {canDelete && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteTemplate(template.templateId)}
                    disabled={isDeleting}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="text-xs text-muted-foreground">
              Created {new Date(template.createdAt).toLocaleDateString()}
            </div>
            <div className="flex gap-2">
              {!isDefault && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSetDefaultTemplate(template.templateId)}
                  disabled={isUpdatingPreferences}
                >
                  <Star className="h-3 w-3 mr-1" />
                  Set as Default
                </Button>
              )}
              {isDefault && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSetDefaultTemplate(null)}
                  disabled={isUpdatingPreferences}
                >
                  Clear Default
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (showBuilder) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            {editingTemplate ? 'Edit SOAP Template' : 'Create New SOAP Template'}
          </h3>
          <Button
            variant="outline"
            onClick={() => {
              setShowBuilder(false);
              setEditingTemplate(null);
            }}
          >
            Back to Templates
          </Button>
        </div>
        <SOAPTemplateBuilder
          initialTemplate={editingTemplate ? {
            templateName: editingTemplate.templateName,
            description: editingTemplate.description || '',
            sections: editingTemplate.sections,
            bodyChartConfig: editingTemplate.bodyChartConfig,
            isActive: editingTemplate.isActive
          } : undefined}
          onSave={editingTemplate ? handleUpdateTemplate : handleCreateTemplate}
          isLoading={isCreating || isUpdating}
        />
      </div>
    );
  }

  if (previewTemplate) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Template Preview</h3>
          <Button
            variant="outline"
            onClick={() => setPreviewTemplate(null)}
          >
            Back to Templates
          </Button>
        </div>
        <SOAPFormRenderer
          template={previewTemplate}
          onSave={() => {}}
          showPreview={true}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
        </TabsList>

        <TabsContent value="templates">
          <div className="space-y-6">
            {/* Templates Header */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">SOAP Templates</h3>
                <p className="text-sm text-muted-foreground">
                  Create and manage customizable SOAP note templates
                </p>
              </div>
              <div className="flex items-center gap-3">
                {canManageClinicTemplates && (
                  <Select
                    value={templatesScope}
                    onValueChange={(value: 'user' | 'clinic') => setTemplatesScope(value)}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">My Templates Only</SelectItem>
                      <SelectItem value="clinic">All Clinic Templates</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                <Button onClick={() => setShowBuilder(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Template
                </Button>
              </div>
            </div>

            {/* Templates List */}
            <div className="space-y-4">
              {isLoadingTemplates ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
                  <p className="mt-2 text-sm text-muted-foreground">Loading templates...</p>
                </div>
              ) : templates.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium mb-2">No templates found</h3>
                    <p className="text-muted-foreground mb-4">
                      Get started by creating your first SOAP template
                    </p>
                    <Button onClick={() => setShowBuilder(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Your First Template
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {templates.map(renderTemplateCard)}
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="preferences">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold">SOAP Preferences</h3>
              <p className="text-sm text-muted-foreground">
                Configure your default settings for SOAP notes
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Default Template</CardTitle>
                <CardDescription>
                  Choose a default template that will be pre-selected when creating new SOAP notes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoadingPreferences ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Select
                      value={userPreferences?.defaultSOAPTemplate || 'none'}
                      onValueChange={(value) => handleSetDefaultTemplate(value === 'none' ? null : value)}
                      disabled={isUpdatingPreferences}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a default template" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No default template</SelectItem>
                        {templates
                          .filter(t => t.isActive)
                          .map((template) => (
                            <SelectItem key={template.templateId} value={template.templateId}>
                              {template.templateName}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    
                    {userPreferences?.defaultSOAPTemplate && (
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <p className="text-sm text-blue-700">
                          <strong>Current default:</strong> {
                            templates.find(t => t.templateId === userPreferences.defaultSOAPTemplate)?.templateName || 
                            'Unknown template'
                          }
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Settings</CardTitle>
                <CardDescription>
                  Additional preferences for SOAP notes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Auto-save</h4>
                    <p className="text-sm text-muted-foreground">
                      SOAP notes are automatically saved as you work. No additional configuration needed.
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Body Chart</h4>
                    <p className="text-sm text-muted-foreground">
                      Body chart annotations are stored efficiently and can be viewed in past reports without needing image files.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};