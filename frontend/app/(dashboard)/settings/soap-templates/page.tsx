"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SOAPSettings } from '@/components/settings/SOAPSettings';
import { 
  FileText, 
  ArrowLeft, 
  Settings,
  Plus,
  Star,
  List
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function SOAPTemplatesPage() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState('overview');

  // Handle backwards compatibility with ?tab=soap from old settings
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'soap') {
      setActiveTab('manage');
    }
  }, [searchParams]);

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
            <h1 className="text-2xl font-bold text-gray-900">SOAP Templates</h1>
            <p className="text-gray-600">
              Create, manage, and organize your SOAP note templates
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Link href="/settings/soap-templates/create">
          <Card className="hover:shadow-md transition-shadow cursor-pointer border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500 text-white rounded-lg">
                  <Plus className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Create New Template</h3>
                  <p className="text-sm text-gray-600">Build a custom SOAP note template</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/settings/soap-templates/default">
          <Card className="hover:shadow-md transition-shadow cursor-pointer border-yellow-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-500 text-white rounded-lg">
                  <Star className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Choose Default Template</h3>
                  <p className="text-sm text-gray-600">Set your preferred default template</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Main Content Tabs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Template Management
          </CardTitle>
          <CardDescription>
            Manage all aspects of your SOAP templates and preferences
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <List className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="manage" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Manage & Configure
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-6">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-3">SOAP Template Features</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card className="border-gray-100">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <FileText className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold mb-1">Structured Documentation</h4>
                            <p className="text-sm text-gray-600">
                              Create organized SOAP notes with customizable sections (Subjective, Objective, Assessment, Plan)
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-gray-100">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-purple-100 rounded-lg">
                            <Plus className="h-5 w-5 text-purple-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold mb-1">Flexible Question Types</h4>
                            <p className="text-sm text-gray-600">
                              Support for text fields, checkboxes, dropdowns, and custom input types
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-gray-100">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <Star className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold mb-1">Default Templates</h4>
                            <p className="text-sm text-gray-600">
                              Set preferred templates that auto-load when creating new SOAP notes
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-gray-100">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-orange-100 rounded-lg">
                            <Settings className="h-5 w-5 text-orange-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold mb-1">Body Chart Integration</h4>
                            <p className="text-sm text-gray-600">
                              Include visual body charts for anatomical documentation and annotation
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-3">Getting Started</h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-sm flex items-center justify-center font-semibold mt-0.5">
                        1
                      </div>
                      <div>
                        <h4 className="font-medium">Create Your First Template</h4>
                        <p className="text-sm text-gray-600">
                          Use the &quot;Create New Template&quot; button to build your first SOAP note template
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-sm flex items-center justify-center font-semibold mt-0.5">
                        2
                      </div>
                      <div>
                        <h4 className="font-medium">Set Default Preferences</h4>
                        <p className="text-sm text-gray-600">
                          Choose which template should be automatically selected when creating new notes
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-sm flex items-center justify-center font-semibold mt-0.5">
                        3
                      </div>
                      <div>
                        <h4 className="font-medium">Start Documenting</h4>
                        <p className="text-sm text-gray-600">
                          Navigate to SOAP Notes to begin creating structured patient documentation
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="manage" className="mt-6">
              <SOAPSettings />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}