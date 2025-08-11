"use client";

import React, { useState } from 'react';
import SOAPErrorBoundary from '@/components/soap/ErrorBoundary';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SOAPFormRenderer } from '@/components/soap/SOAPFormRenderer';
import { 
  useGetSOAPTemplatesQuery, 
  SOAPTemplate 
} from '@/store/api/soapTemplatesApi';
import { 
  useGetUserPreferencesQuery, 
  useUpdateUserPreferencesMutation 
} from '@/store/api/userPreferencesApi';
import { useAppSelector } from '@/hooks/redux';
import { selectUserRole } from '@/store/slices/authSlice';
import { useToast } from '@/hooks/useToast';
import { useRouter } from 'next/navigation';
import { 
  Star, 
  ArrowLeft, 
  Eye,
  FileText,
  CheckCircle,
  Info,
  User,
  Users
} from 'lucide-react';
import Link from 'next/link';

function ChooseDefaultTemplatePage() {
  const [selectedTemplate, setSelectedTemplate] = useState<SOAPTemplate | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<SOAPTemplate | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  
  const userRole = useAppSelector(selectUserRole);
  const { toast } = useToast();
  const router = useRouter();

  // API hooks
  const { data: templatesData, isLoading: isLoadingTemplates } = useGetSOAPTemplatesQuery({ scope: 'user' });
  const { data: preferencesData, isLoading: isLoadingPreferences } = useGetUserPreferencesQuery();
  const [updatePreferences] = useUpdateUserPreferencesMutation();

  const templates = templatesData?.templates || [];
  const userPreferences = preferencesData?.preferences;
  const currentDefaultTemplateId = userPreferences?.defaultSOAPTemplate;
  const currentDefaultTemplate = templates.find(t => t.templateId === currentDefaultTemplateId);

  const handleSetDefaultTemplate = async (templateId: string | null) => {
    setIsUpdating(true);
    try {
      await updatePreferences({
        defaultSOAPTemplate: templateId || undefined
      }).unwrap();
      
      const templateName = templates.find(t => t.templateId === templateId)?.templateName;
      
      toast.success("Success", templateId 
        ? `"${templateName}" set as your default template`
        : "Default template preference cleared");

      // Redirect back to settings after successful update
      setTimeout(() => {
        router.push('/settings');
      }, 1500);
      
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to update default template");
    } finally {
      setIsUpdating(false);
    }
  };

  const renderTemplateCard = (template: SOAPTemplate) => {
    const isCurrentDefault = template.templateId === currentDefaultTemplateId;
    const isSelected = selectedTemplate?.templateId === template.templateId;
    
    const totalQuestions = template.sections ? Object.values(template.sections).reduce(
      (total, section) => total + (section.questions?.length || 0),
      0
    ) : 0;

    return (
      <Card 
        key={template.templateId} 
        className={`cursor-pointer transition-all duration-200 ${
          isSelected ? 'ring-2 ring-blue-500 border-blue-200' : 'hover:shadow-md'
        }`}
        onClick={() => setSelectedTemplate(template)}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <CardTitle className="text-lg">{template.templateName}</CardTitle>
                {isCurrentDefault && (
                  <Badge variant="default" className="flex items-center gap-1">
                    <Star className="h-3 w-3" />
                    Current Default
                  </Badge>
                )}
                {isSelected && !isCurrentDefault && (
                  <Badge variant="outline" className="flex items-center gap-1 border-blue-200 text-blue-700">
                    <CheckCircle className="h-3 w-3" />
                    Selected
                  </Badge>
                )}
              </div>
              {template.description && (
                <CardDescription className="mb-3">
                  {template.description}
                </CardDescription>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewTemplate(template);
              }}
              className="shrink-0"
            >
              <Eye className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-4 text-muted-foreground">
              <div className="flex items-center gap-1">
                <FileText className="h-3 w-3" />
                {totalQuestions} questions
              </div>
              {template.bodyChartConfig?.enabled && (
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
            <div className="text-xs text-muted-foreground">
              {new Date(template.createdAt).toLocaleDateString()}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (previewTemplate) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => setPreviewTemplate(null)}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Template Selection
          </Button>
          <h1 className="text-2xl font-bold text-gray-900">Template Preview</h1>
          <p className="text-gray-600">Preview: {previewTemplate.templateName}</p>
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
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Navigation Header */}
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <Link href="/settings">
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Settings
            </Button>
          </Link>
        </div>
        
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-yellow-100 rounded-lg">
            <Star className="h-6 w-6 text-yellow-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Choose Default SOAP Template</h1>
            <p className="text-gray-600">
              Select which template should be pre-selected when creating new SOAP notes
            </p>
          </div>
        </div>
      </div>

      {/* Current Default Info */}
      {currentDefaultTemplate && (
        <Alert className="mb-6 border-blue-200 bg-blue-50">
          <Info className="h-4 w-4" />
          <AlertDescription className="text-blue-800">
            <strong>Current default:</strong> &quot;{currentDefaultTemplate.templateName}&quot; - 
            This template will be automatically selected when creating new SOAP notes.
          </AlertDescription>
        </Alert>
      )}

      {/* Template Selection */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Available Templates
          </CardTitle>
          <CardDescription>
            Click on a template to select it, then use the action buttons below to set as default
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingTemplates ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading templates...</p>
            </div>
          ) : templates.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Templates Available</h3>
              <p className="text-muted-foreground mb-4">
                You need to create SOAP templates before you can set a default
              </p>
              <Link href="/settings/soap-templates/create">
                <Button>
                  Create Your First Template
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {templates
                .filter(template => template.isActive)
                .map(renderTemplateCard)}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      {templates.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Set Default Template</CardTitle>
            <CardDescription>
              Choose how you want to handle your default template preference
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Quick Select Dropdown */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quick Select Default Template
                </label>
                <Select
                  value={currentDefaultTemplateId || 'none'}
                  onValueChange={(value) => {
                    if (value !== currentDefaultTemplateId) {
                      handleSetDefaultTemplate(value === 'none' ? null : value);
                    }
                  }}
                  disabled={isUpdating}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a default template" />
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
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-4 border-t">
                {selectedTemplate && (
                  <Button
                    onClick={() => handleSetDefaultTemplate(selectedTemplate.templateId)}
                    disabled={isUpdating || selectedTemplate.templateId === currentDefaultTemplateId}
                    className="flex items-center gap-2"
                  >
                    <Star className="h-4 w-4" />
                    {isUpdating ? 'Setting...' : 'Set as Default'}
                  </Button>
                )}
                
                {currentDefaultTemplateId && (
                  <Button
                    variant="outline"
                    onClick={() => handleSetDefaultTemplate(null)}
                    disabled={isUpdating}
                  >
                    Clear Default
                  </Button>
                )}
                
                <div className="flex-1" />
                
                <Link href="/settings">
                  <Button variant="secondary">
                    Done
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function WrappedChooseDefaultTemplatePage() {
  return (
    <SOAPErrorBoundary>
      <ChooseDefaultTemplatePage />
    </SOAPErrorBoundary>
  );
}