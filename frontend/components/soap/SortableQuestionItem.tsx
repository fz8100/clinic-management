"use client";

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SOAPTemplateQuestion } from '@/store/api/soapTemplatesApi';
import { QUESTION_TYPES } from './SOAPQuestionTypes';
import { GripVertical, Edit, Trash2, AlertCircle } from 'lucide-react';

interface SortableQuestionItemProps {
  question: SOAPTemplateQuestion;
  onEdit: () => void;
  onDelete: () => void;
}

export const SortableQuestionItem: React.FC<SortableQuestionItemProps> = ({
  question,
  onEdit,
  onDelete
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const questionType = QUESTION_TYPES.find(type => type.type === question.type);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${isDragging ? 'opacity-50' : ''}`}
    >
      <Card className="p-3 hover:shadow-md transition-shadow">
        <div className="flex items-center gap-3">
          {/* Drag Handle */}
          <div
            {...attributes}
            {...listeners}
            className="cursor-move text-gray-400 hover:text-gray-600"
          >
            <GripVertical className="h-4 w-4" />
          </div>

          {/* Question Type Icon */}
          <div className="text-blue-600">
            {questionType?.icon}
          </div>

          {/* Question Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-medium text-sm text-gray-900 truncate">
                {question.label}
              </h4>
              {question.required && (
                <AlertCircle className="h-3 w-3 text-red-500" />
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {questionType?.label || question.type}
              </Badge>
              {question.options && question.options.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {question.options.length} options
                </Badge>
              )}
              {question.displayIf && (
                <Badge variant="outline" className="text-xs">
                  Conditional
                </Badge>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onEdit}
              className="h-8 w-8 p-0"
            >
              <Edit className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Question Preview */}
        {question.placeholder && (
          <div className="mt-2 ml-7">
            <p className="text-xs text-gray-500 italic">
              Placeholder: {question.placeholder}
            </p>
          </div>
        )}
      </Card>
    </div>
  );
};