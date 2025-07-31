'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Save, Upload, Eye, EyeOff, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ModernPageHeader, ModernSectionCard, ModernFormSection } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme } from '@/lib/designSystem';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/useToast';
import { useRouter, useParams } from 'next/navigation';
import { useAppSelector } from '@/hooks/redux';
import { selectUserClinic } from '@/store/slices/authSlice';
import ImageUpload from '@/components/ImageUpload';
import Link from 'next/link';

export default function EditStaffPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.userId as string;
  const { toast } = useToast();
  const clinicId = useAppSelector(selectUserClinic);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    role: 'staff',
    department: '',
    specialization: '',
    bio: '',
    status: 'active',
  });
  
  const [currentProfileImageUrl, setCurrentProfileImageUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  // Mock data loading - in real app this would be an API call
  useEffect(() => {
    // Simulate loading staff data
    const loadStaffData = () => {
      setFormData({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phoneNumber: '(555) 123-4567',
        role: 'staff',
        department: 'general',
        specialization: 'General Practitioner',
        bio: 'Experienced healthcare professional with 10+ years in family medicine.',
        status: 'active',
      });
    };
    
    if (userId) {
      loadStaffData();
    }
  }, [userId]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleImageUploaded = (imageUrl: string) => {
    setCurrentProfileImageUrl(imageUrl);
    toast.success('Profile image updated successfully');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.firstName || !formData.lastName || !formData.email) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    
    try {
      // TODO: Add API call to update staff
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
      
      toast.success('Staff member updated successfully');
      router.push('/clinic-admin/staff');
    } catch (error: any) {
      toast.error('Failed to update staff member');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title="Edit Staff Member"
        description="Update staff member information and permissions for your clinic management system"
        icon={User}
        variant="primary"
        breadcrumb={[
          { label: "Staff Management", href: "/clinic-admin/staff" },
          { label: "Edit Member" }
        ]}
        actions={
          <Link href="/clinic-admin/staff">
            <Button 
              variant="outline"
              className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Staff
            </Button>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Modern Personal Information */}
        <ModernSectionCard 
          title="Personal Information"
          description="Basic information and contact details for the staff member"
          icon={User}
        >
          <div className="p-6 space-y-6">
            <ModernFormSection title="Profile Image" icon={Upload}>
              <ImageUpload
                currentImageUrl={currentProfileImageUrl}
                onImageUploaded={handleImageUploaded}
                uploadEndpoint={`/api/staff-images/upload/${userId}`}
                maxSizeMB={5}
                label="Profile Image"
              />
            </ModernFormSection>
            
            <ModernFormSection title="Full Name" icon={User}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="text-sm font-medium text-gray-700">
                    First Name *
                  </Label>
                  <Input
                    id="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-sm font-medium text-gray-700">
                    Last Name *
                  </Label>
                  <Input
                    id="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    required
                  />
                </div>
              </div>
            </ModernFormSection>
            
            <ModernFormSection title="Contact Information" icon={User}>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                    Email Address *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    required
                  />
                  <p className="text-xs text-gray-600">This will be used for system login and notifications</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber" className="text-sm font-medium text-gray-700">
                    Phone Number
                  </Label>
                  <Input
                    id="phoneNumber"
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                  />
                  <p className="text-xs text-gray-600">Optional - for contact and emergency purposes</p>
                </div>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Professional Information */}
        <ModernSectionCard 
          title="Professional Information"
          description="Role, department, and specialization details for the staff member"
          icon={Save}
        >
          <div className="p-6 space-y-6">
            <ModernFormSection title="Department & Role" icon={Save}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="department" className="text-sm font-medium text-gray-700">
                    Department
                  </Label>
                  <Select value={formData.department} onValueChange={(value) => handleInputChange('department', value)}>
                    <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">🩺 General Medicine</SelectItem>
                      <SelectItem value="cardiology">❤️ Cardiology</SelectItem>
                      <SelectItem value="pediatrics">👶 Pediatrics</SelectItem>
                      <SelectItem value="orthopedics">🦴 Orthopedics</SelectItem>
                      <SelectItem value="dermatology">🧴 Dermatology</SelectItem>
                      <SelectItem value="nursing">👩‍⚕️ Nursing</SelectItem>
                      <SelectItem value="administration">📋 Administration</SelectItem>
                      <SelectItem value="support">🛠️ Support Staff</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-600">Choose the primary department</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="specialization" className="text-sm font-medium text-gray-700">
                    Specialization
                  </Label>
                  <Input
                    id="specialization"
                    value={formData.specialization}
                    onChange={(e) => handleInputChange('specialization', e.target.value)}
                    placeholder="e.g., Cardiologist, Registered Nurse"
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                  />
                  <p className="text-xs text-gray-600">Specific area of expertise or certification</p>
                </div>
              </div>
            </ModernFormSection>
            
            <ModernFormSection title="Professional Background" icon={User}>
              <div className="space-y-2">
                <Label htmlFor="bio" className="text-sm font-medium text-gray-700">
                  Professional Bio
                </Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  placeholder="Brief description of experience, qualifications, and expertise. This will be visible to patients and other staff members..."
                  rows={4}
                  className="border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none"
                />
                <p className="text-xs text-gray-600">Optional - Include relevant experience, education, and certifications</p>
              </div>
            </ModernFormSection>
            
            <ModernFormSection title="Account Status" icon={EyeOff}>
              <div className="space-y-2">
                <Label htmlFor="status" className="text-sm font-medium text-gray-700">
                  Status
                </Label>
                <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
                  <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">✅ Active</SelectItem>
                    <SelectItem value="inactive">⏸️ Inactive</SelectItem>
                    <SelectItem value="suspended">🚫 Suspended</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-600">Controls the staff member's access to the system</p>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Actions */}
        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-gray-200">
          <Link href="/clinic-admin/staff">
            <Button 
              variant="outline" 
              type="button"
              className="w-full sm:w-auto h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
            >
              Cancel
            </Button>
          </Link>
          <Button 
            type="submit" 
            disabled={isLoading}
            className="w-full sm:w-auto h-11 px-8 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Updating Staff Member...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Update Staff Member
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}