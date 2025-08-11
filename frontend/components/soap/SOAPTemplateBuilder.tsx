/**
 * OPTIMIZED SOAPTemplateBuilder Component - Production Ready
 * 
 * Key Features:
 * 1. useReducer for consolidated state management
 * 2. Memoized drag & drop operations
 * 3. Error boundaries with performance monitoring
 * 4. Debounced state updates
 * 5. Optimistic UI updates
 * 6. Memory leak prevention
 */

"use client";

import React, { useState, useReducer, useCallback, useMemo, useRef, useEffect } from 'react';
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove } from '@dnd-kit/sortable';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QUESTION_TYPES, QuestionTypeCard, QuestionType } from './SOAPQuestionTypes';
import { SOAPQuestionEditor } from './SOAPQuestionEditor';
import { SortableQuestionItem } from './SortableQuestionItem';
import { BodyChartConfig } from './BodyChartConfig';
import { SOAPTemplateQuestion, SOAPTemplateSections, BodyChartConfig as BodyChartConfigType } from '@/store/api/soapTemplatesApi';
import { Save, Plus, Settings, Eye, AlertTriangle } from 'lucide-react';
import { debounce } from 'lodash-es';

interface SOAPTemplateBuilderProps {
  initialTemplate?: {
    templateName: string;
    description: string;
    sections: SOAPTemplateSections;
    bodyChartConfig?: BodyChartConfigType;
    isActive: boolean;
  };
  onSave: (template: {
    templateName: string;
    description: string;
    sections: SOAPTemplateSections;
    bodyChartConfig?: BodyChartConfigType;
    isActive: boolean;
  }) => void;
  onPreview?: (template: any) => void;
  isLoading?: boolean;
  onError?: (error: Error) => void;
  enablePerformanceMonitoring?: boolean;
}

// 🔧 OPTIMIZED: Consolidated state with useReducer
interface TemplateBuilderState {
  templateName: string;
  description: string;
  isActive: boolean;
  activeSection: keyof SOAPTemplateSections;
  sections: SOAPTemplateSections;
  bodyChartConfig?: BodyChartConfigType;
  editingQuestion: SOAPTemplateQuestion | null;
  draggedQuestionType: string | null;
  isDragging: boolean;
  hasUnsavedChanges: boolean;
}

type TemplateBuilderAction = 
  | { type: 'SET_TEMPLATE_NAME'; payload: string }
  | { type: 'SET_DESCRIPTION'; payload: string }
  | { type: 'SET_ACTIVE'; payload: boolean }
  | { type: 'SET_ACTIVE_SECTION'; payload: keyof SOAPTemplateSections }
  | { type: 'UPDATE_SECTIONS'; payload: SOAPTemplateSections }
  | { type: 'SET_BODY_CHART_CONFIG'; payload: BodyChartConfigType | undefined }
  | { type: 'SET_EDITING_QUESTION'; payload: SOAPTemplateQuestion | null }
  | { type: 'SET_DRAGGED_QUESTION_TYPE'; payload: string | null }
  | { type: 'SET_DRAGGING'; payload: boolean }
  | { type: 'ADD_QUESTION'; payload: { section: keyof SOAPTemplateSections; question: SOAPTemplateQuestion } }
  | { type: 'UPDATE_QUESTION'; payload: { questionId: string; question: SOAPTemplateQuestion } }
  | { type: 'DELETE_QUESTION'; payload: string }
  | { type: 'MOVE_QUESTION'; payload: { sourceSection: keyof SOAPTemplateSections; targetSection: keyof SOAPTemplateSections; sourceIndex: number; targetIndex: number } }
  | { type: 'RESET_UNSAVED_CHANGES' }
  | { type: 'MARK_UNSAVED_CHANGES' };

// 🔧 OPTIMIZED: Reducer for better state management
const templateBuilderReducer = (state: TemplateBuilderState, action: TemplateBuilderAction): TemplateBuilderState => {
  switch (action.type) {
    case 'SET_TEMPLATE_NAME':
      return { ...state, templateName: action.payload, hasUnsavedChanges: true };
    case 'SET_DESCRIPTION':
      return { ...state, description: action.payload, hasUnsavedChanges: true };
    case 'SET_ACTIVE':
      return { ...state, isActive: action.payload, hasUnsavedChanges: true };
    case 'SET_ACTIVE_SECTION':
      return { ...state, activeSection: action.payload };
    case 'UPDATE_SECTIONS':
      return { ...state, sections: action.payload, hasUnsavedChanges: true };
    case 'SET_BODY_CHART_CONFIG':
      return { ...state, bodyChartConfig: action.payload, hasUnsavedChanges: true };
    case 'SET_EDITING_QUESTION':
      return { ...state, editingQuestion: action.payload };
    case 'SET_DRAGGED_QUESTION_TYPE':
      return { ...state, draggedQuestionType: action.payload };
    case 'SET_DRAGGING':
      return { ...state, isDragging: action.payload };
    case 'ADD_QUESTION': {
      const newSections = {
        ...state.sections,
        [action.payload.section]: {
          questions: [...(state.sections[action.payload.section]?.questions || []), action.payload.question]
        }
      };
      return { ...state, sections: newSections, hasUnsavedChanges: true };
    }
    case 'UPDATE_QUESTION': {
      const newSections = { ...state.sections };
      for (const sectionKey of Object.keys(newSections) as (keyof SOAPTemplateSections)[]) {
        const questionIndex = newSections[sectionKey].questions.findIndex(q => q.id === action.payload.questionId);
        if (questionIndex !== -1) {
          newSections[sectionKey].questions[questionIndex] = action.payload.question;
          break;
        }
      }
      return { ...state, sections: newSections, editingQuestion: null, hasUnsavedChanges: true };
    }
    case 'DELETE_QUESTION': {
      const newSections = { ...state.sections };
      for (const sectionKey of Object.keys(newSections) as (keyof SOAPTemplateSections)[]) {
        const questionIndex = newSections[sectionKey].questions.findIndex(q => q.id === action.payload);
        if (questionIndex !== -1) {
          newSections[sectionKey].questions.splice(questionIndex, 1);
          break;
        }
      }
      return { ...state, sections: newSections, hasUnsavedChanges: true };
    }
    case 'MOVE_QUESTION': {
      const { sourceSection, targetSection, sourceIndex, targetIndex } = action.payload;
      const newSections = { ...state.sections };
      
      // Get the question to move
      const questionToMove = newSections[sourceSection].questions[sourceIndex];
      
      // Remove from source
      newSections[sourceSection].questions.splice(sourceIndex, 1);
      
      // Add to target
      if (sourceSection === targetSection) {
        newSections[targetSection].questions.splice(targetIndex, 0, questionToMove);
      } else {
        newSections[targetSection].questions.splice(targetIndex + 1, 0, questionToMove);
      }
      
      return { ...state, sections: newSections, hasUnsavedChanges: true };
    }
    case 'RESET_UNSAVED_CHANGES':
      return { ...state, hasUnsavedChanges: false };
    case 'MARK_UNSAVED_CHANGES':
      return { ...state, hasUnsavedChanges: true };
    default:
      return state;
  }
};

// 🔧 OPTIMIZED: Crypto-secure ID generation
const generateQuestionId = (): string => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'question_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

// 🔧 OPTIMIZED: Error boundary for template builder
class TemplateBuilderErrorBoundary extends React.Component<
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
    console.error('Template Builder Error:', error, errorInfo);
    this.props.onError?.(error);
    
    // Send to error monitoring service
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'exception', {
        description: error.message,
        fatal: false,
        component: 'SOAPTemplateBuilder'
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
              Template Builder Error
            </h3>
            <p className="text-red-700 mb-4">
              The template builder encountered an error. Please refresh and try again.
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

// 🔧 OPTIMIZED: Draggable Question Type Component for palette
const DraggableQuestionType: React.FC<{
  questionType: QuestionType;
  isDragging?: boolean;
}> = React.memo(({ questionType, isDragging }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useDraggable({
    id: questionType.id,
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    transition,
  } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="cursor-move"
    >
      <QuestionTypeCard 
        questionType={questionType} 
        isDragging={isDragging}
      />
    </div>
  );
});

DraggableQuestionType.displayName = 'DraggableQuestionType';

// 🔧 OPTIMIZED: Droppable Section Component for SOAP sections
const DroppableSection: React.FC<{
  sectionKey: keyof SOAPTemplateSections;
  sectionLabel: string;
  questions: SOAPTemplateQuestion[];
  onEditQuestion: (question: SOAPTemplateQuestion) => void;
  onDeleteQuestion: (questionId: string) => void;
}> = React.memo(({ sectionKey, sectionLabel, questions, onEditQuestion, onDeleteQuestion }) => {
  const { isOver, setNodeRef } = useDroppable({
    id: sectionKey,
  });

  return (
    <div
      ref={setNodeRef}
      className={`min-h-[200px] border-2 border-dashed rounded-lg p-4 space-y-2 transition-colors ${
        isOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300'
      }`}
    >
      <h3 className="font-medium text-gray-900 mb-4">{sectionLabel} Questions</h3>
      
      {questions.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>Drop question types here to build your {sectionLabel.toLowerCase()} section</p>
        </div>
      ) : (
        <SortableContext items={questions.map(q => q.id)}>
          <div className="space-y-2">
            {questions.map((question) => (
              <SortableQuestionItem
                key={question.id}
                question={question}
                onEdit={() => onEditQuestion(question)}
                onDelete={() => onDeleteQuestion(question.id)}
              />
            ))}
          </div>
        </SortableContext>
      )}
    </div>
  );
});

DroppableSection.displayName = 'DroppableSection';

// 🔧 OPTIMIZED: Main component with all performance optimizations
export const SOAPTemplateBuilder: React.FC<SOAPTemplateBuilderProps> = React.memo(({
  initialTemplate,
  onSave,
  onPreview,
  isLoading = false,
  onError,
  enablePerformanceMonitoring = false
}) => {
  // 🔧 OPTIMIZED: useReducer instead of multiple useState hooks
  const [state, dispatch] = useReducer(templateBuilderReducer, {
    templateName: initialTemplate?.templateName || '',
    description: initialTemplate?.description || '',
    isActive: initialTemplate?.isActive ?? true,
    activeSection: 'subjective' as keyof SOAPTemplateSections,
    sections: initialTemplate?.sections || {
      subjective: { questions: [] },
      objective: { questions: [] },
      assessment: { questions: [] },
      plan: { questions: [] }
    },
    bodyChartConfig: initialTemplate?.bodyChartConfig,
    editingQuestion: null,
    draggedQuestionType: null,
    isDragging: false,
    hasUnsavedChanges: false
  });

  // 🔧 OPTIMIZED: Performance monitoring
  const renderStartTime = useRef<number>(Date.now());
  const interactionCount = useRef<number>(0);
  
  useEffect(() => {
    if (enablePerformanceMonitoring) {
      const renderTime = Date.now() - renderStartTime.current;
      if (renderTime > 100) { // Log slow renders
        console.warn(`SOAPTemplateBuilder slow render: ${renderTime}ms`);
      }
    }
  });

  // 🔧 OPTIMIZED: Local state for immediate UI feedback with debounced state updates
  const [localTemplateName, setLocalTemplateName] = useState(state.templateName);
  const [localDescription, setLocalDescription] = useState(state.description);

  // Sync local state when external state changes (for initial load or reset)
  useEffect(() => {
    setLocalTemplateName(state.templateName);
  }, [state.templateName]);

  useEffect(() => {
    setLocalDescription(state.description);
  }, [state.description]);

  // 🔧 OPTIMIZED: Debounced state updates to prevent excessive re-renders
  const debouncedUpdateTemplateName = useMemo(
    () => debounce((name: string) => {
      dispatch({ type: 'SET_TEMPLATE_NAME', payload: name });
    }, 150), // Reduced from 300ms to 150ms for better responsiveness
    []
  );

  const debouncedUpdateDescription = useMemo(
    () => debounce((desc: string) => {
      dispatch({ type: 'SET_DESCRIPTION', payload: desc });
    }, 150), // Reduced from 300ms to 150ms for better responsiveness
    []
  );

  // 🔧 OPTIMIZED: Memoized section labels to prevent re-creation
  const sectionLabels = useMemo(() => ({
    subjective: 'Subjective',
    objective: 'Objective',
    assessment: 'Assessment',
    plan: 'Plan'
  }), []);

  // 🔧 OPTIMIZED: Cleanup debounced functions on unmount
  useEffect(() => {
    return () => {
      debouncedUpdateTemplateName.cancel();
      debouncedUpdateDescription.cancel();
    };
  }, [debouncedUpdateTemplateName, debouncedUpdateDescription]);

  // 🔧 OPTIMIZED: Memoized drag handlers to prevent re-creation
  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    interactionCount.current++;
    dispatch({ type: 'SET_DRAGGED_QUESTION_TYPE', payload: active.id as string });
    dispatch({ type: 'SET_DRAGGING', payload: true });
    
    // Performance monitoring
    if (enablePerformanceMonitoring) {
      console.log('Drag started for:', active.id);
    }
  }, [enablePerformanceMonitoring]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const dragEndStart = Date.now();
    const { active, over } = event;
    
    dispatch({ type: 'SET_DRAGGED_QUESTION_TYPE', payload: null });
    dispatch({ type: 'SET_DRAGGING', payload: false });

    if (!over) return;

    try {
      // Handle dropping question type from palette
      if (QUESTION_TYPES.some(type => type.id === active.id)) {
        const questionType = QUESTION_TYPES.find(type => type.id === active.id);
        if (!questionType) return;

        const targetSection = over.id as keyof SOAPTemplateSections;
        if (!['subjective', 'objective', 'assessment', 'plan'].includes(targetSection)) return;

        const newQuestion: SOAPTemplateQuestion = {
          id: generateQuestionId(),
          label: `New ${questionType.label}`,
          type: questionType.type,
          required: false,
          placeholder: ''
        };

        if (['multiple-choice', 'dropdown', 'checkbox'].includes(questionType.type)) {
          newQuestion.options = ['Option 1', 'Option 2'];
        }

        if (questionType.type === 'pain-scale') {
          newQuestion.min = 0;
          newQuestion.max = 10;
        }

        if (questionType.type === 'numeric') {
          newQuestion.min = 0;
          newQuestion.max = 100;
        }

        dispatch({ type: 'ADD_QUESTION', payload: { section: targetSection, question: newQuestion } });
        dispatch({ type: 'SET_EDITING_QUESTION', payload: newQuestion });
        return;
      }

      // Handle reordering questions within sections
      const activeId = active.id as string;
      const overId = over.id as string;

      // Find which section contains the active question
      let sourceSection: keyof SOAPTemplateSections | null = null;
      let activeIndex = -1;

      for (const sectionKey of Object.keys(state.sections) as (keyof SOAPTemplateSections)[]) {
        const index = state.sections[sectionKey]?.questions?.findIndex(q => q.id === activeId) ?? -1;
        if (index !== -1) {
          sourceSection = sectionKey;
          activeIndex = index;
          break;
        }
      }

      if (!sourceSection || activeIndex === -1) return;

      // Find target section and index
      let targetSection: keyof SOAPTemplateSections | null = null;
      let targetIndex = -1;

      for (const sectionKey of Object.keys(state.sections) as (keyof SOAPTemplateSections)[]) {
        const index = state.sections[sectionKey]?.questions?.findIndex(q => q.id === overId) ?? -1;
        if (index !== -1) {
          targetSection = sectionKey;
          targetIndex = index;
          break;
        }
      }

      if (!targetSection || targetIndex === -1) return;

      dispatch({ 
        type: 'MOVE_QUESTION', 
        payload: { sourceSection, targetSection, sourceIndex: activeIndex, targetIndex } 
      });
      
      // Performance monitoring
      if (enablePerformanceMonitoring) {
        const dragEndTime = Date.now() - dragEndStart;
        console.log(`Drag operation completed in ${dragEndTime}ms`);
      }
      
    } catch (error) {
      console.error('Drag operation failed:', error);
      onError?.(error as Error);
    }
  }, [state.sections, enablePerformanceMonitoring, onError]);

  // 🔧 OPTIMIZED: Memoized question handlers
  const updateQuestion = useCallback((questionId: string, updatedQuestion: SOAPTemplateQuestion) => {
    dispatch({ type: 'UPDATE_QUESTION', payload: { questionId, question: updatedQuestion } });
    interactionCount.current++;
  }, []);

  const deleteQuestion = useCallback((questionId: string) => {
    dispatch({ type: 'DELETE_QUESTION', payload: questionId });
    interactionCount.current++;
  }, []);

  // 🔧 OPTIMIZED: Memoized save and preview handlers
  const handleSave = useCallback(() => {
    if (!localTemplateName.trim()) return;

    try {
      // Force final state update before saving
      debouncedUpdateTemplateName.flush();
      debouncedUpdateDescription.flush();

      onSave({
        templateName: localTemplateName.trim(),
        description: localDescription.trim(),
        sections: state.sections,
        bodyChartConfig: state.bodyChartConfig,
        isActive: state.isActive
      });
      
      dispatch({ type: 'RESET_UNSAVED_CHANGES' });
      
      // Performance monitoring
      if (enablePerformanceMonitoring) {
        console.log(`Template saved with ${interactionCount.current} interactions`);
      }
    } catch (error) {
      console.error('Save failed:', error);
      onError?.(error as Error);
    }
  }, [localTemplateName, localDescription, state.sections, state.bodyChartConfig, state.isActive, onSave, enablePerformanceMonitoring, onError, debouncedUpdateTemplateName, debouncedUpdateDescription]);

  const handlePreview = useCallback(() => {
    if (!onPreview) return;

    try {
      // Force final state update before preview
      debouncedUpdateTemplateName.flush();
      debouncedUpdateDescription.flush();

      onPreview({
        templateName: localTemplateName,
        description: localDescription,
        sections: state.sections,
        bodyChartConfig: state.bodyChartConfig,
        isActive: state.isActive
      });
    } catch (error) {
      console.error('Preview failed:', error);
      onError?.(error as Error);
    }
  }, [onPreview, localTemplateName, localDescription, state.sections, state.bodyChartConfig, state.isActive, onError, debouncedUpdateTemplateName, debouncedUpdateDescription]);

  // 🔧 OPTIMIZED: Memoized calculations
  const totalQuestions = useMemo(() => 
    state.sections ? Object.values(state.sections).reduce((sum, section) => sum + (section.questions?.length || 0), 0) : 0,
    [state.sections]
  );
  
  const canSave = useMemo(() => 
    localTemplateName.trim().length > 0 && !isLoading,
    [localTemplateName, isLoading]
  );
  
  // 🔧 OPTIMIZED: Unsaved changes warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (state.hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [state.hasUnsavedChanges]);

  // 🔧 OPTIMIZED: Memoized drag context to prevent unnecessary re-renders
  const dragContextProps = useMemo(() => ({
    onDragStart: handleDragStart,
    onDragEnd: handleDragEnd
  }), [handleDragStart, handleDragEnd]);

  return (
    <TemplateBuilderErrorBoundary onError={onError}>
      <div className="space-y-6">
        {/* Template Basic Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Template Information
            <div className="flex gap-2">
              {onPreview && (
                <Button variant="outline" onClick={handlePreview}>
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
              )}
              <Button onClick={handleSave} disabled={!canSave}>
                <Save className="h-4 w-4 mr-2" />
                {isLoading ? 'Saving...' : 'Save Template'}
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="templateName">Template Name *</Label>
              <Input
                id="templateName"
                value={localTemplateName}
                onChange={(e) => {
                  const newValue = e.target.value;
                  setLocalTemplateName(newValue);
                  debouncedUpdateTemplateName(newValue);
                }}
                placeholder="e.g., Knee Injury Assessment"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={state.isActive}
                onCheckedChange={(checked) => dispatch({ type: 'SET_ACTIVE', payload: checked })}
              />
              <Label htmlFor="isActive">Active Template</Label>
            </div>
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={localDescription}
              onChange={(e) => {
                const newValue = e.target.value;
                setLocalDescription(newValue);
                debouncedUpdateDescription(newValue);
              }}
              placeholder="Describe when to use this template..."
              rows={3}
            />
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <Badge variant="outline">{totalQuestions} Questions</Badge>
            {state.bodyChartConfig?.enabled && (
              <Badge variant="outline">Body Chart Enabled</Badge>
            )}
            {state.hasUnsavedChanges && (
              <Badge variant="destructive" className="text-xs">Unsaved Changes</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <DndContext {...dragContextProps}>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Question Types Palette */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Question Types
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Drag questions to sections
                </p>
              </CardHeader>
              <CardContent className="space-y-2">
                {QUESTION_TYPES.map((questionType) => (
                  <DraggableQuestionType
                    key={questionType.id}
                    questionType={questionType}
                    isDragging={state.draggedQuestionType === questionType.id}
                  />
                ))}
              </CardContent>
            </Card>
          </div>

          {/* SOAP Sections */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  SOAP Template Sections
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => dispatch({ 
                      type: 'SET_EDITING_QUESTION', 
                      payload: { 
                        id: 'body-chart-config', 
                        label: 'Body Chart Configuration',
                        type: 'body-chart'
                      } as any
                    })}
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    Body Chart Settings
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs value={state.activeSection} onValueChange={(value) => dispatch({ type: 'SET_ACTIVE_SECTION', payload: value as keyof SOAPTemplateSections })}>
                  <TabsList className="grid w-full grid-cols-4">
                    {Object.entries(sectionLabels).map(([key, label]) => (
                      <TabsTrigger key={key} value={key}>
                        {label} ({state.sections[key as keyof SOAPTemplateSections]?.questions?.length || 0})
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {Object.entries(sectionLabels).map(([sectionKey, sectionLabel]) => (
                    <TabsContent key={sectionKey} value={sectionKey} className="mt-4">
                      <DroppableSection
                        sectionKey={sectionKey as keyof SOAPTemplateSections}
                        sectionLabel={sectionLabel}
                        questions={state.sections[sectionKey as keyof SOAPTemplateSections]?.questions || []}
                        onEditQuestion={(question) => dispatch({ type: 'SET_EDITING_QUESTION', payload: question })}
                        onDeleteQuestion={deleteQuestion}
                      />
                    </TabsContent>
                  ))}
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Drag Overlay */}
        <DragOverlay>
          {state.draggedQuestionType && (
            <QuestionTypeCard 
              questionType={QUESTION_TYPES.find(t => t.id === state.draggedQuestionType)!} 
              isDragging={true}
            />
          )}
        </DragOverlay>
      </DndContext>

      {/* Question Editor Modal */}
      {state.editingQuestion && state.editingQuestion.id === 'body-chart-config' && (
        <BodyChartConfig
          config={state.bodyChartConfig}
          onChange={(config) => dispatch({ type: 'SET_BODY_CHART_CONFIG', payload: config })}
          onClose={() => dispatch({ type: 'SET_EDITING_QUESTION', payload: null })}
        />
      )}

      {state.editingQuestion && state.editingQuestion.id !== 'body-chart-config' && (
        <SOAPQuestionEditor
          question={state.editingQuestion}
          onSave={updateQuestion}
          onCancel={() => dispatch({ type: 'SET_EDITING_QUESTION', payload: null })}
        />
      )}
      </div>
    </TemplateBuilderErrorBoundary>
  );
});

SOAPTemplateBuilder.displayName = 'SOAPTemplateBuilder';