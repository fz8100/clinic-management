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
import { useGetUserQuery, useUpdateUserMutation } from '@/store/api/usersApi';
import { useGetStaffImageQuery } from '@/store/api/staffImagesApi';
import { useGetStaffByIdQuery, useUpdateStaffMutation } from '@/store/api/staffApi';
import ImageUpload from '@/components/ImageUpload';
import OptimizedLink from '@/components/navigation/OptimizedLink';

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
  
  // RTK Query hooks
  const { data: staffData, isLoading: isLoadingStaff, error: staffError } = useGetStaffByIdQuery(userId, {
    skip: !userId,
  });
  const { data: imageData } = useGetStaffImageQuery(userId, {
    skip: !userId,
  });
  const [updateStaff, { isLoading: isUpdatingStaff }] = useUpdateStaffMutation();
  const isLoading = isLoadingStaff || isUpdatingStaff;

  // Load staff data from API
  useEffect(() => {
    if (staffData?.staff) {
      const staff = staffData.staff;
      setFormData({
        firstName: staff.firstName || '',
        lastName: staff.lastName || '',
        email: staff.email || '',
        phoneNumber: staff.phoneNumber || '',
        role: staff.role || 'staff',
        department: staff.department || '',
        specialization: staff.specialization || '',
        bio: staff.bio || '',
        status: staff.status || 'active',
      });
    }
  }, [staffData]);
  
  // Load image URL from API
  useEffect(() => {
    if (imageData?.signedUrl) {
      setCurrentProfileImageUrl(imageData.signedUrl);
    }
  }, [imageData]);

  const handleInputChange = (field: string, value: string) => {
    // Format phone number as user types
    if (field === 'phoneNumber') {
      // Remove all non-digits
      const digitsOnly = value.replace(/\D/g, '');
      
      // Format as (XXX) XXX-XXXX for US numbers
      if (digitsOnly.length <= 10) {
        let formatted = digitsOnly;
        if (digitsOnly.length >= 6) {
          formatted = `(${digitsOnly.slice(0, 3)}) ${digitsOnly.slice(3, 6)}-${digitsOnly.slice(6)}`;
        } else if (digitsOnly.length >= 3) {
          formatted = `(${digitsOnly.slice(0, 3)}) ${digitsOnly.slice(3)}`;
        }
        value = formatted;
      } else {
        // For international numbers, just limit length
        value = digitsOnly.slice(0, 15);
      }
    }
    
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
    
    // Prepare update data, excluding empty optional fields
    const updateData: any = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      status: formData.status as "active" | "inactive" | "suspended",
    };

    // Only include optional fields if they have values
    if (formData.phoneNumber && formData.phoneNumber.trim()) {
      // Send only digits to backend for validation
      const phoneDigits = formData.phoneNumber.replace(/\D/g, '');
      if (phoneDigits.length >= 10) {
        updateData.phoneNumber = phoneDigits;
      }
    }
    if (formData.specialization && formData.specialization.trim()) {
      updateData.specialization = formData.specialization.trim();
    }
    if (formData.department && formData.department.trim()) {
      updateData.department = formData.department.trim();
    }

    try {
      await updateStaff({
        staffId: userId,
        data: updateData
      }).unwrap();
      
      toast.success('Staff member updated successfully');
      router.push('/clinic-admin/staff');
    } catch (error: any) {
      console.error('Update error:', error);
      toast.error(error?.data?.message || 'Failed to update staff member');
    }
  };

  // Show loading state while fetching staff data
  if (isLoadingStaff) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading staff member details...</p>
        </div>
      </div>
    );
  }

  // Show error state if staff not found
  if (staffError) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <p className="text-red-600 mb-4">Failed to load staff member details</p>
          <OptimizedLink href="/clinic-admin/staff">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Staff
            </Button>
          </OptimizedLink>
        </div>
      </div>
    );
  }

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
          <OptimizedLink href="/clinic-admin/staff">
            <Button 
              variant="outline"
              className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Staff
            </Button>
          </OptimizedLink>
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
                userId={userId}
                currentImageUrl={currentProfileImageUrl}
                onImageUploaded={handleImageUploaded}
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
          <OptimizedLink href="/clinic-admin/staff">
            <Button 
              variant="outline" 
              type="button"
              className="w-full sm:w-auto h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
            >
              Cancel
            </Button>
          </OptimizedLink>
          <Button 
            type="submit" 
            disabled={isLoading}
            className="w-full sm:w-auto h-11 px-8 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUpdatingStaff ? (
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