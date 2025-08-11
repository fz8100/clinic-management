"use client";

import React from 'react';
import { 
  Type, 
  AlignLeft, 
  ListOrdered, 
  ChevronDown, 
  Scale, 
  Check, 
  Calendar, 
  Hash,
  User
} from 'lucide-react';

export interface QuestionType {
  id: string;
  label: string;
  icon: React.ReactNode;
  description: string;
  type: 'short-answer' | 'long-answer' | 'multiple-choice' | 'dropdown' | 'pain-scale' | 'checkbox' | 'date' | 'numeric' | 'body-chart';
}

export const QUESTION_TYPES: QuestionType[] = [
  {
    id: 'short-answer',
    label: 'Short Answer',
    icon: <Type className="h-4 w-4" />,
    description: 'Single line text input',
    type: 'short-answer'
  },
  {
    id: 'long-answer',
    label: 'Long Answer',
    icon: <AlignLeft className="h-4 w-4" />,
    description: 'Multi-line text area',
    type: 'long-answer'
  },
  {
    id: 'multiple-choice',
    label: 'Multiple Choice',
    icon: <ListOrdered className="h-4 w-4" />,
    description: 'Radio buttons with options',
    type: 'multiple-choice'
  },
  {
    id: 'dropdown',
    label: 'Dropdown',
    icon: <ChevronDown className="h-4 w-4" />,
    description: 'Select dropdown menu',
    type: 'dropdown'
  },
  {
    id: 'pain-scale',
    label: 'Pain Scale',
    icon: <Scale className="h-4 w-4" />,
    description: '0-10 pain rating scale',
    type: 'pain-scale'
  },
  {
    id: 'checkbox',
    label: 'Checkbox',
    icon: <Check className="h-4 w-4" />,
    description: 'Multiple selection checkboxes',
    type: 'checkbox'
  },
  {
    id: 'date',
    label: 'Date',
    icon: <Calendar className="h-4 w-4" />,
    description: 'Date picker',
    type: 'date'
  },
  {
    id: 'numeric',
    label: 'Numeric',
    icon: <Hash className="h-4 w-4" />,
    description: 'Number input with optional range',
    type: 'numeric'
  },
  {
    id: 'body-chart',
    label: 'Body Chart',
    icon: <User className="h-4 w-4" />,
    description: 'Anatomical diagram with annotations',
    type: 'body-chart'
  }
];

export const QuestionTypeCard: React.FC<{ 
  questionType: QuestionType; 
  onClick?: () => void; 
  isDragging?: boolean;
}> = ({ questionType, onClick, isDragging = false }) => {
  return (
    <div
      onClick={onClick}
      className={`
        p-3 border rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md hover:border-blue-300 bg-white
        ${isDragging ? 'opacity-50 rotate-3 scale-95' : 'hover:scale-105'}
      `}
    >
      <div className="flex items-center gap-3">
        <div className="text-blue-600">
          {questionType.icon}
        </div>
        <div className="flex-1">
          <h4 className="font-medium text-sm text-gray-900">
            {questionType.label}
          </h4>
          <p className="text-xs text-gray-500 mt-1">
            {questionType.description}
          </p>
        </div>
      </div>
    </div>
  );
};