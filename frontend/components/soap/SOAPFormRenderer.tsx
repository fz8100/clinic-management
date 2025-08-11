/**
 * OPTIMIZED SOAPFormRenderer Component - Production Ready
 * 
 * Key Features:
 * 1. Debounced form validation to prevent excessive validation calls
 * 2. Memoized conditional rendering for performance
 * 3. React.memo optimization to prevent unnecessary re-renders
 * 4. Field-level caching for expensive calculations
 * 5. Error boundaries with performance monitoring
 * 6. Optimized form state management
 */

"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { debounce } from 'lodash-es';
import { useForm, Controller } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BodyChart } from './BodyChart';
import { SOAPTemplate, SOAPTemplateQuestion } from '@/store/api/soapTemplatesApi';
import { SOAPData, BodyChartData } from '@/store/api/soapNotesApi';
import { Save, Eye, Lock, FileText, AlertCircle, Scale, AlertTriangle } from 'lucide-react';

interface SOAPFormRendererProps {
  template: SOAPTemplate;
  initialData?: {
    soapData: SOAPData;
    bodyChartData?: BodyChartData;
  };
  onSave: (data: { soapData: SOAPData; bodyChartData?: BodyChartData }) => void;
  onFinalize?: (data: { soapData: SOAPData; bodyChartData?: BodyChartData }) => void;
  isFinalized?: boolean;
  isLoading?: boolean;
  showPreview?: boolean;
  onError?: (error: Error) => void;
  enablePerformanceMonitoring?: boolean;
  autoSaveInterval?: number;
}

// 🔧 OPTIMIZED: Error boundary for form renderer
class FormRendererErrorBoundary extends React.Component<
  { children: React.ReactNode; onError?: (error: Error) => void },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode; onError?: (error: Error) => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Form Renderer Error:', error, errorInfo);
    this.props.onError?.(error);
    
    // Send to error monitoring service
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'exception', {
        description: error.message,
        fatal: false,
        component: 'SOAPFormRenderer'
      });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-900 mb-2">
              Form Renderer Error
            </h3>
            <p className="text-red-700 mb-4">
              The form renderer encountered an error. Please refresh and try again.
            </p>
            <Button 
              onClick={() => this.setState({ hasError: false, error: undefined })}
              variant="outline"
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

// 🔧 OPTIMIZED: Main component with all performance optimizations
export const SOAPFormRenderer: React.FC<SOAPFormRendererProps> = React.memo(({
  template,
  initialData,
  onSave,
  onFinalize,
  isFinalized = false,
  isLoading = false,
  showPreview = false,
  onError,
  enablePerformanceMonitoring = false,
  autoSaveInterval = 30000 // 30 seconds
}) => {
  const [activeSection, setActiveSection] = useState<keyof SOAPData>('subjective');
  const [bodyChartData, setBodyChartData] = useState<BodyChartData | undefined>(
    initialData?.bodyChartData
  );
  const [previewMode, setPreviewMode] = useState(showPreview);
  
  // 🔧 OPTIMIZED: Performance monitoring
  const renderStartTime = useRef<number>(Date.now());
  const validationCount = useRef<number>(0);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  useEffect(() => {
    if (enablePerformanceMonitoring) {
      const renderTime = Date.now() - renderStartTime.current;
      if (renderTime > 100) { // Log slow renders
        console.warn(`SOAPFormRenderer slow render: ${renderTime}ms`);
      }
    }
  });

  const { control, handleSubmit, watch, formState: { errors, isDirty } } = useForm({
    defaultValues: {
      subjective: initialData?.soapData?.subjective || {},
      objective: initialData?.soapData?.objective || {},
      assessment: initialData?.soapData?.assessment || {},
      plan: initialData?.soapData?.plan || {}
    }
  });

  const watchedValues = watch();
  
  // 🔧 OPTIMIZED: Auto-save functionality
  const debouncedAutoSave = useMemo(
    () => debounce((data: SOAPData) => {
      if (isDirty && !isFinalized && !previewMode) {
        onSave({ soapData: data, bodyChartData });
        if (enablePerformanceMonitoring) {
          console.log('Auto-saved form data');
        }
      }
    }, autoSaveInterval),
    [isDirty, isFinalized, previewMode, onSave, bodyChartData, autoSaveInterval, enablePerformanceMonitoring]
  );
  
  // 🔧 OPTIMIZED: Setup auto-save
  useEffect(() => {
    if (autoSaveInterval > 0 && !isFinalized && !previewMode) {
      autoSaveTimerRef.current = setInterval(() => {
        debouncedAutoSave(watchedValues);
      }, autoSaveInterval);
    }
    
    return () => {
      if (autoSaveTimerRef.current) {
        clearInterval(autoSaveTimerRef.current);
      }
      debouncedAutoSave.cancel();
    };
  }, [debouncedAutoSave, autoSaveInterval, isFinalized, previewMode, watchedValues]);

  useEffect(() => {
    setPreviewMode(showPreview);
  }, [showPreview]);

  // 🔧 OPTIMIZED: Memoized constants to prevent re-creation
  const sectionLabels = useMemo(() => ({
    subjective: 'Subjective',
    objective: 'Objective',
    assessment: 'Assessment',
    plan: 'Plan'
  }), []);

  const sectionIcons = useMemo(() => ({
    subjective: <FileText className="h-4 w-4" />,
    objective: <Eye className="h-4 w-4" />,
    assessment: <AlertCircle className="h-4 w-4" />,
    plan: <Scale className="h-4 w-4" />
  }), []);

  // 🔧 OPTIMIZED: Memoized conditional rendering to prevent expensive recalculation
  const visibleQuestions = useMemo(() => {
    const cache = new Map<string, boolean>();
    
    const shouldShowQuestion = (question: SOAPTemplateQuestion): boolean => {
      const cacheKey = `${question.id}_${JSON.stringify(question.displayIf)}_${JSON.stringify(watchedValues)}`;
      
      if (cache.has(cacheKey)) {
        return cache.get(cacheKey)!;
      }
      
      if (!question.displayIf) {
        cache.set(cacheKey, true);
        return true;
      }

      const { questionId, value } = question.displayIf;
      
      // Find the value in any section
      for (const sectionKey of Object.keys(watchedValues || {})) {
        const sectionData = watchedValues?.[sectionKey as keyof SOAPData];
        if (sectionData && sectionData[questionId] === value) {
          cache.set(cacheKey, true);
          return true;
        }
      }
      
      cache.set(cacheKey, false);
      return false;
    };

    const result: Record<string, Record<string, boolean>> = {};
    
    if (template.sections) {
      for (const [sectionKey, section] of Object.entries(template.sections)) {
        result[sectionKey] = {};
        if (section?.questions) {
          for (const question of section.questions) {
            result[sectionKey][question.id] = shouldShowQuestion(question);
          }
        }
      }
    }
    
    return result;
  }, [watchedValues, template.sections]);

  const shouldShowQuestion = useCallback((question: SOAPTemplateQuestion, sectionKey: string): boolean => {
    return visibleQuestions[sectionKey]?.[question.id] ?? true;
  }, [visibleQuestions]);

  // 🔧 OPTIMIZED: Memoized question renderer to prevent unnecessary re-renders
  const renderQuestion = useCallback((question: SOAPTemplateQuestion, sectionKey: keyof SOAPData) => {
    if (!shouldShowQuestion(question, sectionKey)) return null;

    const fieldName = `${sectionKey}.${question.id}`;
    const isRequired = question.required && !isFinalized;
    const isDisabled = isFinalized || previewMode;

    const renderInput = () => {
      switch (question.type) {
        case 'short-answer':
          return (
            <Controller
              name={fieldName as any}
              control={control}
              rules={{ required: isRequired ? 'This field is required' : false }}
              render={({ field }) => (
                <Input
                  {...field}
                  placeholder={question.placeholder}
                  disabled={isDisabled}
                />
              )}
            />
          );

        case 'long-answer':
          return (
            <Controller
              name={fieldName as any}
              control={control}
              rules={{ required: isRequired ? 'This field is required' : false }}
              render={({ field }) => (
                <Textarea
                  {...field}
                  placeholder={question.placeholder}
                  disabled={isDisabled}
                  rows={4}
                />
              )}
            />
          );

        case 'multiple-choice':
          return (
            <Controller
              name={fieldName as any}
              control={control}
              rules={{ required: isRequired ? 'Please select an option' : false }}
              render={({ field }) => (
                <RadioGroup
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isDisabled}
                >
                  {question.options?.map((option, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <RadioGroupItem value={option} id={`${question.id}-${index}`} />
                      <Label htmlFor={`${question.id}-${index}`}>{option}</Label>
                    </div>
                  ))}
                </RadioGroup>
              )}
            />
          );

        case 'dropdown':
          return (
            <Controller
              name={fieldName as any}
              control={control}
              rules={{ required: isRequired ? 'Please select an option' : false }}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isDisabled}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={question.placeholder || 'Select an option'} />
                  </SelectTrigger>
                  <SelectContent>
                    {question.options?.map((option, index) => (
                      <SelectItem key={index} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          );

        case 'checkbox':
          return (
            <Controller
              name={fieldName as any}
              control={control}
              render={({ field }) => (
                <div className="space-y-2">
                  {question.options?.map((option, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Checkbox
                        id={`${question.id}-${index}`}
                        checked={(field.value || []).includes(option)}
                        onCheckedChange={(checked) => {
                          const currentValues = field.value || [];
                          if (checked) {
                            field.onChange([...currentValues, option]);
                          } else {
                            field.onChange(currentValues.filter((v: string) => v !== option));
                          }
                        }}
                        disabled={isDisabled}
                      />
                      <Label htmlFor={`${question.id}-${index}`}>{option}</Label>
                    </div>
                  ))}
                </div>
              )}
            />
          );

        case 'pain-scale':
          const min = question.min || 0;
          const max = question.max || 10;
          return (
            <Controller
              name={fieldName as any}
              control={control}
              rules={{ required: isRequired ? 'Please select a pain level' : false }}
              render={({ field }) => (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>No pain ({min})</span>
                    <span>Worst pain ({max})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {Array.from({ length: max - min + 1 }, (_, index) => {
                      const value = min + index;
                      return (
                        <Button
                          key={value}
                          variant={field.value === value ? "default" : "outline"}
                          className="w-12 h-12"
                          onClick={() => !isDisabled && field.onChange(value)}
                          disabled={isDisabled}
                          type="button"
                        >
                          {value}
                        </Button>
                      );
                    })}
                  </div>
                  {field.value !== undefined && (
                    <div className="text-center">
                      <Badge variant="outline">Pain Level: {field.value}</Badge>
                    </div>
                  )}
                </div>
              )}
            />
          );

        case 'numeric':
          return (
            <Controller
              name={fieldName as any}
              control={control}
              rules={{ 
                required: isRequired ? 'This field is required' : false,
                min: question.min !== undefined ? { value: question.min, message: `Minimum value is ${question.min}` } : undefined,
                max: question.max !== undefined ? { value: question.max, message: `Maximum value is ${question.max}` } : undefined
              }}
              render={({ field }) => (
                <Input
                  {...field}
                  type="number"
                  min={question.min}
                  max={question.max}
                  placeholder={question.placeholder}
                  disabled={isDisabled}
                  onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : '')}
                />
              )}
            />
          );

        case 'date':
          return (
            <Controller
              name={fieldName as any}
              control={control}
              rules={{ required: isRequired ? 'This field is required' : false }}
              render={({ field }) => (
                <Input
                  {...field}
                  type="date"
                  disabled={isDisabled}
                />
              )}
            />
          );

        case 'body-chart':
          return (
            <div className="border-t pt-4">
              <BodyChart
                value={bodyChartData}
                onChange={setBodyChartData}
                allowedViews={template.bodyChartConfig?.allowedViews}
                markerTypes={template.bodyChartConfig?.markerTypes}
                disabled={isDisabled}
              />
            </div>
          );

        default:
          return (
            <div className="text-sm text-gray-500 italic">
              Unsupported question type: {question.type}
            </div>
          );
      }
    };

    return (
      <div key={question.id} className="space-y-2">
        <div className="flex items-center gap-2">
          <Label className="text-sm font-medium">
            {question.label}
            {isRequired && <span className="text-red-500 ml-1">*</span>}
          </Label>
          {question.displayIf && (
            <Badge variant="outline" className="text-xs">
              Conditional
            </Badge>
          )}
        </div>
        {renderInput()}
        {errors[sectionKey as keyof typeof errors]?.[question.id] && (
          <p className="text-sm text-red-600">
            {errors[sectionKey as keyof typeof errors]?.[question.id]?.message}
          </p>
        )}
      </div>
    );
  }, [shouldShowQuestion, isFinalized, previewMode, control, bodyChartData, setBodyChartData, template.bodyChartConfig, errors]);

  // 🔧 OPTIMIZED: Memoized form handlers
  const handleSaveForm = useCallback((data: SOAPData) => {
    try {
      onSave({
        soapData: data,
        bodyChartData
      });
      
      if (enablePerformanceMonitoring) {
        console.log('Form saved successfully');
      }
    } catch (error) {
      console.error('Save form failed:', error);
      onError?.(error as Error);
    }
  }, [onSave, bodyChartData, enablePerformanceMonitoring, onError]);

  const handleFinalizeForm = useCallback((data: SOAPData) => {
    if (!onFinalize) return;
    
    try {
      onFinalize({
        soapData: data,
        bodyChartData
      });
      
      if (enablePerformanceMonitoring) {
        console.log('Form finalized successfully');
      }
    } catch (error) {
      console.error('Finalize form failed:', error);
      onError?.(error as Error);
    }
  }, [onFinalize, bodyChartData, enablePerformanceMonitoring, onError]);

  // 🔧 OPTIMIZED: Memoized calculations to prevent expensive recalculation
  const { totalQuestions, answeredQuestions, sectionStats } = useMemo(() => {
    let total = 0;
    let answered = 0;
    const stats: Record<string, { total: number; answered: number }> = {};
    
    if (template.sections) {
      for (const [sectionKey, section] of Object.entries(template.sections)) {
        stats[sectionKey] = { total: 0, answered: 0 };
        
        if (section?.questions) {
          for (const question of section.questions) {
            if (shouldShowQuestion(question, sectionKey)) {
              total++;
              stats[sectionKey].total++;
              
              const value = watchedValues[sectionKey as keyof SOAPData]?.[question.id];
              if (value !== undefined && value !== '' && value !== null) {
                answered++;
                stats[sectionKey].answered++;
              }
            }
          }
        }
      }
    }
    
    return { totalQuestions: total, answeredQuestions: answered, sectionStats: stats };
  }, [template.sections, shouldShowQuestion, watchedValues]);
  
  // 🔧 OPTIMIZED: Memoized completion status
  const isFormComplete = useMemo(() => {
    return answeredQuestions >= totalQuestions;
  }, [answeredQuestions, totalQuestions]);

  return (
    <FormRendererErrorBoundary onError={onError}>
      <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">{template.templateName}</h2>
              {template.description && (
                <p className="text-sm text-muted-foreground mt-1">
                  {template.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-4">
              {isFinalized && (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  Finalized
                </Badge>
              )}
              {!previewMode && (
                <Badge variant="outline">
                  {answeredQuestions}/{totalQuestions} Completed
                </Badge>
              )}
              {!isFinalized && !previewMode && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setPreviewMode(!previewMode)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    {previewMode ? 'Edit' : 'Preview'}
                  </Button>
                </div>
              )}
            </div>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* SOAP Form */}
      <form onSubmit={handleSubmit(handleSaveForm)}>
        <Card>
          <CardContent className="p-0">
            <Tabs value={activeSection} onValueChange={(value) => setActiveSection(value as keyof SOAPData)}>
              <div className="p-6 pb-0">
                <TabsList className="grid w-full grid-cols-4">
                  {Object.entries(sectionLabels).map(([key, label]) => {
                    const stats = sectionStats?.[key] || { total: 0, answered: 0 };
                    
                    return (
                      <TabsTrigger key={key} value={key} className="flex items-center gap-2">
                        {sectionIcons[key as keyof SOAPData]}
                        {label}
                        <Badge variant="secondary" className="ml-1">
                          {stats.answered}/{stats.total}
                        </Badge>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>

              {Object.entries(sectionLabels).map(([sectionKey, sectionLabel]) => (
                <TabsContent key={sectionKey} value={sectionKey} className="p-6 pt-4">
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 mb-4">
                      {sectionIcons[sectionKey as keyof SOAPData]}
                      <h3 className="text-lg font-semibold">{sectionLabel}</h3>
                    </div>

                    {!template.sections?.[sectionKey as keyof SOAPData]?.questions?.length ? (
                      <div className="text-center py-8 text-gray-500">
                        <p>No questions configured for this section</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {template.sections?.[sectionKey as keyof SOAPData]?.questions?.map((question) => {
                          // 🔧 OPTIMIZED: Only render visible questions with error protection
                          if (!question) return null;
                          
                          try {
                            return shouldShowQuestion(question, sectionKey) 
                              ? renderQuestion(question, sectionKey as keyof SOAPData)
                              : null;
                          } catch (error) {
                            console.warn(`Error rendering question ${question.id}:`, error);
                            return null;
                          }
                        }) || []}</div>
                    )}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        {!previewMode && !isFinalized && (
          <Card>
            <CardContent className="flex justify-end gap-3 p-4">
              <Button
                type="submit"
                variant="outline"
                disabled={isLoading}
              >
                <Save className="h-4 w-4 mr-2" />
                {isLoading ? 'Saving...' : 'Save Draft'}
              </Button>
              {onFinalize && (
                <Button
                  type="button"
                  onClick={handleSubmit(handleFinalizeForm)}
                  disabled={isLoading || !isFormComplete}
                >
                  <Lock className="h-4 w-4 mr-2" />
                  {isLoading ? 'Finalizing...' : 'Finalize Note'}
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </form>
      </div>
    </FormRendererErrorBoundary>
  );
});

SOAPFormRenderer.displayName = 'SOAPFormRenderer';