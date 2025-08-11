"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { BodyChartConfig as BodyChartConfigType } from '@/store/api/soapTemplatesApi';
import { Save, X, Plus, Trash2, User, Users } from 'lucide-react';

interface BodyChartConfigProps {
  config?: BodyChartConfigType;
  onChange: (config: BodyChartConfigType | undefined) => void;
  onClose: () => void;
}

const DEFAULT_MARKER_TYPES = [
  { id: 'pain', label: 'Pain', color: '#ef4444', icon: '⚡' },
  { id: 'injury', label: 'Injury', color: '#f59e0b', icon: '🩹' },
  { id: 'treatment', label: 'Treatment Area', color: '#10b981', icon: '🎯' },
  { id: 'scar', label: 'Scar', color: '#6b7280', icon: '📍' },
  { id: 'swelling', label: 'Swelling', color: '#3b82f6', icon: '🔵' },
];

const BODY_CHART_VIEWS = [
  { id: 'front-male', label: 'Front (Male)', icon: <User className="h-4 w-4" /> },
  { id: 'back-male', label: 'Back (Male)', icon: <User className="h-4 w-4" /> },
  { id: 'front-female', label: 'Front (Female)', icon: <Users className="h-4 w-4" /> },
  { id: 'back-female', label: 'Back (Female)', icon: <Users className="h-4 w-4" /> },
] as const;

export const BodyChartConfig: React.FC<BodyChartConfigProps> = ({
  config,
  onChange,
  onClose
}) => {
  const [formData, setFormData] = useState<BodyChartConfigType>({
    enabled: false,
    allowedViews: ['front-male'],
    markerTypes: [...DEFAULT_MARKER_TYPES]
  });

  useEffect(() => {
    if (config) {
      setFormData(config);
    }
  }, [config]);

  const handleSave = () => {
    if (formData.enabled) {
      onChange(formData);
    } else {
      onChange(undefined);
    }
    onClose();
  };

  const updateFormData = (updates: Partial<BodyChartConfigType>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const toggleView = (viewId: typeof BODY_CHART_VIEWS[number]['id']) => {
    const allowedViews = [...formData.allowedViews];
    const index = allowedViews.indexOf(viewId);
    
    if (index > -1) {
      if (allowedViews.length > 1) { // Keep at least one view
        allowedViews.splice(index, 1);
      }
    } else {
      allowedViews.push(viewId);
    }
    
    updateFormData({ allowedViews });
  };

  const addMarkerType = () => {
    const markerTypes = [...formData.markerTypes];
    const newId = `marker_${Date.now()}`;
    markerTypes.push({
      id: newId,
      label: 'New Marker',
      color: '#6b7280',
      icon: '📍'
    });
    updateFormData({ markerTypes });
  };

  const updateMarkerType = (index: number, updates: Partial<typeof DEFAULT_MARKER_TYPES[0]>) => {
    const markerTypes = [...formData.markerTypes];
    markerTypes[index] = { ...markerTypes[index], ...updates };
    updateFormData({ markerTypes });
  };

  const removeMarkerType = (index: number) => {
    if (formData.markerTypes.length <= 1) return; // Keep at least one marker type
    
    const markerTypes = [...formData.markerTypes];
    markerTypes.splice(index, 1);
    updateFormData({ markerTypes });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-full max-w-3xl mx-4 max-h-[80vh] overflow-y-auto">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Body Chart Configuration
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Enable Body Chart */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enabled"
                checked={formData.enabled}
                onCheckedChange={(checked) => updateFormData({ enabled: checked })}
              />
              <Label htmlFor="enabled" className="text-base font-medium">
                Enable Body Chart for this Template
              </Label>
            </div>
            <p className="text-sm text-muted-foreground">
              When enabled, doctors can annotate anatomical diagrams with findings, pain points, and treatment areas.
            </p>
          </div>

          {formData.enabled && (
            <>
              {/* Allowed Views */}
              <div className="space-y-4">
                <div>
                  <Label className="text-base font-medium">Available Body Views</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Select which anatomical views doctors can use
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {BODY_CHART_VIEWS.map((view) => (
                    <div
                      key={view.id}
                      className={`
                        p-3 border rounded-lg cursor-pointer transition-all
                        ${formData.allowedViews.includes(view.id)
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                        }
                      `}
                      onClick={() => toggleView(view.id)}
                    >
                      <div className="flex items-center gap-2">
                        {view.icon}
                        <span className="font-medium">{view.label}</span>
                        {formData.allowedViews.includes(view.id) && (
                          <Badge variant="secondary" className="ml-auto">
                            Enabled
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Marker Types */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base font-medium">Annotation Marker Types</Label>
                    <p className="text-sm text-muted-foreground">
                      Define the types of markers doctors can place on the body chart
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={addMarkerType}>
                    <Plus className="h-3 w-3 mr-1" />
                    Add Marker Type
                  </Button>
                </div>

                <div className="space-y-3">
                  {formData.markerTypes.map((markerType, index) => (
                    <div key={markerType.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Marker Type {index + 1}</h4>
                        {formData.markerTypes.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeMarkerType(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div>
                          <Label>Label</Label>
                          <Input
                            value={markerType.label}
                            onChange={(e) => updateMarkerType(index, { label: e.target.value })}
                            placeholder="Marker label"
                          />
                        </div>
                        
                        <div>
                          <Label>Color</Label>
                          <div className="flex items-center gap-2">
                            <Input
                              type="color"
                              value={markerType.color}
                              onChange={(e) => updateMarkerType(index, { color: e.target.value })}
                              className="w-12 h-9 p-1"
                            />
                            <Input
                              value={markerType.color}
                              onChange={(e) => updateMarkerType(index, { color: e.target.value })}
                              placeholder="#000000"
                              className="flex-1"
                            />
                          </div>
                        </div>
                        
                        <div>
                          <Label>Icon</Label>
                          <Input
                            value={markerType.icon}
                            onChange={(e) => updateMarkerType(index, { icon: e.target.value })}
                            placeholder="📍"
                            maxLength={2}
                          />
                        </div>
                        
                        <div className="flex items-end">
                          <div 
                            className="flex items-center justify-center w-12 h-9 border rounded-md text-sm"
                            style={{ backgroundColor: markerType.color + '20', borderColor: markerType.color }}
                          >
                            {markerType.icon}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              <Save className="h-4 w-4 mr-2" />
              Save Configuration
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};