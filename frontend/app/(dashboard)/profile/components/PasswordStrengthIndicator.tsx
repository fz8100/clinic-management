"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Check, X } from "lucide-react";

interface PasswordStrengthIndicatorProps {
  password: string;
  strength: {
    score: number;
    text: string;
    color: string;
    requirements: {
      length: boolean;
      lowercase: boolean;
      uppercase: boolean;
      number: boolean;
      special: boolean;
    };
  };
}

const PasswordStrengthIndicator: React.FC<PasswordStrengthIndicatorProps> = ({
  password,
  strength,
}) => {
  const requirementsList = [
    { key: 'length' as keyof typeof strength.requirements, label: 'At least 8 characters' },
    { key: 'lowercase' as keyof typeof strength.requirements, label: 'One lowercase letter' },
    { key: 'uppercase' as keyof typeof strength.requirements, label: 'One uppercase letter' },
    { key: 'number' as keyof typeof strength.requirements, label: 'One number' },
    { key: 'special' as keyof typeof strength.requirements, label: 'One special character' },
  ];

  const getStrengthColor = (score: number) => {
    if (score <= 2) return 'bg-red-500';
    if (score === 3) return 'bg-yellow-500';
    if (score === 4) return 'bg-orange-500';
    return 'bg-green-500';
  };

  const getStrengthBackground = (score: number) => {
    if (score <= 2) return 'bg-red-50 border-red-200';
    if (score === 3) return 'bg-yellow-50 border-yellow-200';
    if (score === 4) return 'bg-orange-50 border-orange-200';
    return 'bg-green-50 border-green-200';
  };

  return (
    <div className={`p-3 rounded-lg border ${getStrengthBackground(strength.score)}`}>
      {/* Strength Bar */}
      <div className="flex items-center space-x-2 mb-3">
        <div className="flex-1 bg-gray-200 rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${getStrengthColor(strength.score)}`}
            style={{ width: `${(strength.score / 5) * 100}%` }}
          />
        </div>
        <Badge 
          variant="outline" 
          className={`text-xs font-medium ${strength.color} border-current`}
        >
          {strength.text}
        </Badge>
      </div>

      {/* Requirements Checklist */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-gray-700 mb-2">Password Requirements:</p>
        <div className="grid gap-1">
          {requirementsList.map((requirement) => {
            const isValid = strength.requirements[requirement.key];
            
            return (
              <div
                key={requirement.key}
                className={`flex items-center space-x-2 text-xs ${
                  isValid ? 'text-green-700' : 'text-gray-500'
                }`}
              >
                <div className={`w-3 h-3 rounded-full flex items-center justify-center ${
                  isValid ? 'bg-green-500' : 'bg-gray-300'
                }`}>
                  {isValid ? (
                    <Check className="h-2 w-2 text-white" />
                  ) : (
                    <X className="h-2 w-2 text-gray-500" />
                  )}
                </div>
                <span>{requirement.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Security Tips */}
      {strength.score < 4 && (
        <div className="mt-3 p-2 bg-white/50 rounded border">
          <p className="text-xs text-gray-600">
            <strong>Tip:</strong> Use a mix of uppercase, lowercase, numbers, and special characters for better security.
          </p>
        </div>
      )}
    </div>
  );
};

export default PasswordStrengthIndicator;