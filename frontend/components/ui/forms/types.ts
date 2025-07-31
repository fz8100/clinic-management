// Form Component Types

export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'date' | 'select' | 'textarea' | 'switch';
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string; }[];
  rows?: number; // for textarea
}

export interface FormPageProps {
  title: string;
  description: string;
  icon?: React.ComponentType<{ className?: string }>;
  backUrl: string;
  fields: FormField[];
  initialData?: Record<string, any>;
  onSubmit: (data: Record<string, any>) => Promise<void>;
  isLoading?: boolean;
  submitButtonText?: string;
  additionalActions?: React.ReactNode;
}