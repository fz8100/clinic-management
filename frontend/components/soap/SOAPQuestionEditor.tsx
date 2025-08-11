"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { SOAPTemplateQuestion } from '@/store/api/soapTemplatesApi';
import { QUESTION_TYPES } from './SOAPQuestionTypes';
import { Save, X, Plus, Trash2 } from 'lucide-react';

interface SOAPQuestionEditorProps {
  question: SOAPTemplateQuestion;
  onSave: (questionId: string, updatedQuestion: SOAPTemplateQuestion) => void;
  onCancel: () => void;
}

export const SOAPQuestionEditor: React.FC<SOAPQuestionEditorProps> = ({
  question,
  onSave,
  onCancel
}) => {
  const [formData, setFormData] = useState<SOAPTemplateQuestion>(question);

  useEffect(() => {
    setFormData(question);
  }, [question]);

  const questionType = QUESTION_TYPES.find(type => type.type === formData.type);

  const handleSave = () => {
    onSave(question.id, formData);
  };

  const updateFormData = (updates: Partial<SOAPTemplateQuestion>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const addOption = () => {
    const options = formData.options || [];
    updateFormData({
      options: [...options, `Option ${options.length + 1}`]
    });
  };

  const updateOption = (index: number, value: string) => {
    const options = [...(formData.options || [])];
    options[index] = value;
    updateFormData({ options });
  };

  const removeOption = (index: number) => {
    const options = [...(formData.options || [])];
    options.splice(index, 1);
    updateFormData({ options });
  };

  const renderTypeSpecificFields = () => {
    switch (formData.type) {
      case 'multiple-choice':
      case 'dropdown':
      case 'checkbox':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Options</Label>
              <Button variant="outline" size="sm" onClick={addOption}>
                <Plus className="h-3 w-3 mr-1" />
                Add Option
              </Button>
            </div>
            <div className="space-y-2">
              {(formData.options || []).map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={option}
                    onChange={(e) => updateOption(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeOption(index)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        );

      case 'pain-scale':
      case 'numeric':
        return (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Minimum Value</Label>
              <Input
                type="number"
                value={formData.min || 0}
                onChange={(e) => updateFormData({ min: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div>
              <Label>Maximum Value</Label>
              <Input
                type="number"
                value={formData.max || 10}
                onChange={(e) => updateFormData({ max: parseInt(e.target.value) || 10 })}
              />
            </div>
          </div>
        );

      case 'body-chart':
        return (
          <div className="space-y-3">
            <div>
              <Label>Body Chart Type</Label>
              <Select
                value={formData.bodyChartType || 'front-male'}
                onValueChange={(value: any) => updateFormData({ bodyChartType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="front-male">Front (Male)</SelectItem>
                  <SelectItem value="back-male">Back (Male)</SelectItem>
                  <SelectItem value="front-female">Front (Female)</SelectItem>
                  <SelectItem value="back-female">Back (Female)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-full max-w-2xl mx-4 max-h-[80vh] overflow-y-auto">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {questionType?.icon}
              Edit {questionType?.label}
            </div>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <X className="h-4 w-4" />
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Basic Question Settings */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="label">Question Label *</Label>
              <Input
                id="label"
                value={formData.label}
                onChange={(e) => updateFormData({ label: e.target.value })}
                placeholder="Enter your question..."
              />
            </div>

            <div>
              <Label htmlFor="placeholder">Placeholder Text</Label>
              <Input
                id="placeholder"
                value={formData.placeholder || ''}
                onChange={(e) => updateFormData({ placeholder: e.target.value })}
                placeholder="Hint text for users..."
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="required"
                checked={formData.required || false}
                onCheckedChange={(checked) => updateFormData({ required: checked })}
              />
              <Label htmlFor="required">Required Field</Label>
            </div>
          </div>

          {/* Type-Specific Fields */}
          {renderTypeSpecificFields()}

          {/* Conditional Logic */}
          <div className="space-y-4">
            <div className="border-t pt-4">
              <Label className="text-base font-medium">Conditional Logic</Label>
              <p className="text-sm text-muted-foreground mb-3">
                Show this question only when certain conditions are met
              </p>
              
              {formData.displayIf ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">Conditional Question</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateFormData({ displayIf: undefined })}
                      className="text-red-600 hover:text-red-700"
                    >
                      <X className="h-3 w-3 mr-1" />
                      Remove Condition
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Depends on Question ID</Label>
                      <Input
                        value={formData.displayIf.questionId}
                        onChange={(e) => updateFormData({
                          displayIf: { ...formData.displayIf!, questionId: e.target.value }
                        })}
                        placeholder="question_id"
                      />
                    </div>
                    <div>
                      <Label>When Value Equals</Label>
                      <Input
                        value={formData.displayIf.value}
                        onChange={(e) => updateFormData({
                          displayIf: { ...formData.displayIf!, value: e.target.value }
                        })}
                        placeholder="expected_value"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => updateFormData({
                    displayIf: { questionId: '', value: '' }
                  })}
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add Condition
                </Button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!formData.label.trim()}>
              <Save className="h-4 w-4 mr-2" />
              Save Question
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};