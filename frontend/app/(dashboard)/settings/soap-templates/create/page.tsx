"use client";

import React, { useState } from 'react';
import SOAPErrorBoundary from '@/components/soap/ErrorBoundary';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SOAPTemplateBuilder } from '@/components/soap/SOAPTemplateBuilder';
import { useCreateSOAPTemplateMutation } from '@/store/api/soapTemplatesApi';
import { useToast } from '@/hooks/useToast';
import { useRouter } from 'next/navigation';
import { 
  FileText, 
  ArrowLeft, 
  Plus,
  CheckCircle
} from 'lucide-react';
import Link from 'next/link';

function CreateSOAPTemplatePage() {
  const [isCreating, setIsCreating] = useState(false);
  const [createTemplate] = useCreateSOAPTemplateMutation();
  const { toast } = useToast();
  const router = useRouter();

  const handleCreateTemplate = async (templateData: any) => {
    setIsCreating(true);
    try {
      const result = await createTemplate(templateData).unwrap();
      
      toast.success("Success", "SOAP template created successfully");

      // Redirect back to settings after successful creation
      setTimeout(() => {
        router.push('/settings');
      }, 1500);
      
    } catch (error: any) {
      console.error('Error creating template:', error);
      toast.error("Error", error.data?.message || "Failed to create template");
    } finally {
      setIsCreating(false);
    }
  };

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
          <div className="p-2 bg-blue-100 rounded-lg">
            <FileText className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Create New SOAP Template</h1>
            <p className="text-gray-600">
              Build a custom SOAP note template for consistent patient documentation
            </p>
          </div>
        </div>
      </div>

      {/* Information Card */}
      <Card className="mb-6 border-blue-200 bg-blue-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg text-blue-900 flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Template Creation Guide
          </CardTitle>
        </CardHeader>
        <CardContent className="text-blue-800">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">✨ Template Features</h4>
              <ul className="text-sm space-y-1">
                <li>• Custom sections (Subjective, Objective, etc.)</li>
                <li>• Multiple question types</li>
                <li>• Body chart integration</li>
                <li>• Conditional logic</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">📝 Best Practices</h4>
              <ul className="text-sm space-y-1">
                <li>• Use clear, descriptive names</li>
                <li>• Group related questions</li>
                <li>• Test with sample data</li>
                <li>• Keep sections organized</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Template Builder */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Template Builder
          </CardTitle>
          <CardDescription>
            Configure your SOAP template structure, questions, and settings below
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SOAPTemplateBuilder
            onSave={handleCreateTemplate}
            isLoading={isCreating}
          />
        </CardContent>
      </Card>

      {/* Footer Actions */}
      <div className="mt-6 flex items-center justify-between">
        <div className="text-sm text-gray-600">
          <p>💡 <strong>Tip:</strong> You can always edit your template later from the Settings page</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Link href="/settings">
            <Button variant="outline">
              Cancel Creation
            </Button>
          </Link>
          
          <Button 
            onClick={() => toast.info("Template Preview", "Use the preview feature in the builder above to test your template")}
            variant="secondary"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Preview Template
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function WrappedCreateSOAPTemplatePage() {
  return (
    <SOAPErrorBoundary>
      <CreateSOAPTemplatePage />
    </SOAPErrorBoundary>
  );
}