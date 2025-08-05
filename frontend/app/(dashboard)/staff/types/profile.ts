// Staff Profile Module Types

export interface ProfileFormData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  specialization?: string;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export interface ProfileUpdateData {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  specialization?: string;
  currentPassword?: string;
  newPassword?: string;
}

export interface PasswordStrength {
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
}

export interface ProfileImageUploadConfig {
  maxSizeMB: number;
  acceptedTypes: string[];
  compressionQuality: number;
  maxWidth: number;
  maxHeight: number;
}

export interface StaffProfile {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  specialization?: string;
  role: string;
  clinicId: string;
  profileImageUrl?: string;
  status: 'active' | 'inactive' | 'suspended';
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  loginCount: number;
}

export interface ProfileStats {
  appointmentsCompleted: number;
  patientsServed: number;
  averageRating: number;
  experienceYears: number;
  certifications: string[];
}

export interface ProfileActivity {
  date: string;
  action: string;
  description: string;
  type: 'appointment' | 'profile_update' | 'login' | 'system';
}