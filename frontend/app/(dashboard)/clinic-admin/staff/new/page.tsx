'use client';

import React, { useState, useRef } from 'react';
import { ArrowLeft, UserPlus, Save, Upload, Key, RefreshCw, Eye, EyeOff, User, Briefcase, Shield, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useCreateStaffMutation } from '@/store/api/staffApi';
import { useToast } from '@/hooks/useToast';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/hooks/redux';
import { selectUserClinic } from '@/store/slices/authSlice';
import ImageUpload from '@/components/ImageUpload';
import OptimizedLink from '@/components/navigation/OptimizedLink';
import { ModernPageHeader, ModernSectionCard, ModernFormSection } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme } from '@/lib/designSystem';
import { useTranslation } from "@/hooks/useTranslation";

export default function CreateStaffPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { toast } = useToast();
  const clinicId = useAppSelector(selectUserClinic);
  const [createStaff, { isLoading }] = useCreateStaffMutation();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    role: 'staff',
    staffRole: '',
    department: '',
    specialization: '',
    bio: '',
    clinicId: clinicId || '',
    generateCredentials: true,
    username: '',
    password: '',
    profileImageUrl: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [createdUserId, setCreatedUserId] = useState<string | null>(null);

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleImageUploaded = (imageUrl: string) => {
    setFormData(prev => ({
      ...prev,
      profileImageUrl: imageUrl
    }));
  };

  const generateCredentials = () => {
    const username = `${formData.firstName.toLowerCase()}${formData.lastName.toLowerCase()}${Math.floor(Math.random() * 100)}`;
    const password = generateSecurePassword();
    
    setFormData(prev => ({
      ...prev,
      username,
      password
    }));
    
    toast.success('Credentials generated successfully');
  };

  const generateSecurePassword = () => {
    const length = 12;
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    let password = "";
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.staffRole) {
      toast.error('Please fill in all required fields (Name, Email, and Role)');
      return;
    }

    // Clean up phone number - remove non-digits
    const cleanedPhoneNumber = formData.phoneNumber?.replace(/\D/g, '');
    
    // Prepare the data with proper types
    const submitData = {
      ...formData,
      clinicId: clinicId || undefined,
      phoneNumber: cleanedPhoneNumber || undefined,
      // Ensure boolean type for generateCredentials
      generateCredentials: Boolean(formData.generateCredentials),
      // Remove empty strings to avoid validation issues
      department: formData.department || undefined,
      specialization: formData.specialization || undefined,
      staffRole: formData.staffRole || undefined,
      bio: formData.bio || undefined,
      username: formData.username || undefined,
      password: formData.password || undefined,
    };

    console.log('Submitting staff data:', submitData);

    try {
      const result = await createStaff(submitData).unwrap();

      if (result && result.staff && result.staff.userId) {
        setCreatedUserId(result.staff.userId);
        toast.success('Staff member created successfully! You can now upload a profile image.');
      } else {
        console.error('Invalid API response structure:', result);
        toast.error('Staff member created but unable to proceed with image upload. Please refresh the page.');
      }
    } catch (error: any) {
      console.error('Staff creation error details:', error);
      
      // Handle validation errors specifically
      if (error.status === 400 && error.data?.details) {
        const validationErrors = error.data.details;
        console.error('Validation errors:', validationErrors);
        
        // Show first validation error
        const firstError = Array.isArray(validationErrors) ? validationErrors[0] : validationErrors;
        const errorMessage = firstError?.msg || firstError?.message || 'Validation failed';
        toast.error(`Validation Error: ${errorMessage}`);
      } else {
        toast.error(error.data?.message || error.data?.error || 'Failed to create staff member');
      }
    }
  };

  const handleFinish = () => {
    router.push('/clinic-admin/staff');
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title={t('STAFF_MANAGEMENT.ADD_NEW_STAFF_MEMBER')}
        description={t('STAFF_MANAGEMENT.CREATE_COMPREHENSIVE_PROFILE')}
        icon={UserPlus}
        variant="primary"
        breadcrumb={[
          { label: t('STAFF_MANAGEMENT.STAFF_MANAGEMENT'), href: "/staff" },
          { label: t('STAFF_MANAGEMENT.ADD_NEW_STAFF_MEMBER') }
        ]}
        actions={
          <OptimizedLink href="/staff">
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
          title={t('FORMS.PERSONAL_INFORMATION')}
          description={t('STAFF_MANAGEMENT.PERSONAL_INFO_DESCRIPTION')}
          icon={User}
        >
          <div className="p-6 space-y-6">
            <ModernFormSection title={t('FORMS.FULL_NAME')} icon={User}>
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
                    placeholder={t('STAFF_MANAGEMENT.ENTER_FIRST_NAME')}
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
                    placeholder={t('STAFF_MANAGEMENT.ENTER_LAST_NAME')}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    required
                  />
                </div>
              </div>
            </ModernFormSection>
            
            {/* Modern Profile Image */}
            <ModernFormSection title={t('FORMS.PROFILE_IMAGE')} icon={Upload}>
              {createdUserId ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-4">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium text-green-800">
                      Staff member created! Now you can upload a profile image.
                    </span>
                  </div>
                  <ImageUpload
                    userId={createdUserId}
                    onImageUploaded={handleImageUploaded}
                    maxSizeMB={5}
                    label={t('FORMS.UPLOAD_PROFILE_IMAGE')}
                  />
                </div>
              ) : (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
                  <Upload className="h-8 w-8 text-blue-500 mx-auto mb-3" />
                  <h4 className="font-medium text-blue-900 mb-2">{t('FORMS.PROFILE_IMAGE')} {t('FORMS.UPLOAD')}</h4>
                  <p className="text-sm text-blue-700">
                    The profile image can be uploaded after creating the staff member account. 
                    Complete the form below first, then return to add their photo.
                  </p>
                </div>
              )}
            </ModernFormSection>
            
            <ModernFormSection title={t('FORMS.CONTACT_INFORMATION')} icon={Key}>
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
                    placeholder={t('STAFF_MANAGEMENT.ENTER_EMAIL')}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    required
                  />
                  <p className="text-xs text-gray-600">{t('STAFF_MANAGEMENT.EMAIL_LOGIN_DESCRIPTION')}</p>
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
                    placeholder={t('STAFF_MANAGEMENT.ENTER_PHONE')}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                  />
                  <p className="text-xs text-gray-600">{t('STAFF_MANAGEMENT.PHONE_DESCRIPTION')}</p>
                </div>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Professional Information */}
        <ModernSectionCard 
          title={t('FORMS.PROFESSIONAL_INFORMATION')}
          description={t('STAFF_MANAGEMENT.PROFESSIONAL_INFO_DESCRIPTION')}
          icon={Briefcase}
        >
          <div className="p-6 space-y-6">
            <ModernFormSection title={t('FORMS.DEPARTMENT_ROLE')} icon={Briefcase}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="staffRole" className="text-sm font-medium text-gray-700">
                    Role *
                  </Label>
                  <Select onValueChange={(value) => handleInputChange('staffRole', value)}>
                    <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                      <SelectValue placeholder={t('STAFF_MANAGEMENT.SELECT_ROLE')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Doctor">👨‍⚕️ {t('STAFF_MANAGEMENT.DOCTOR')}</SelectItem>
                      <SelectItem value="Nurse">👩‍⚕️ {t('STAFF_MANAGEMENT.NURSE')}</SelectItem>
                      <SelectItem value="Medical Staff">🩺 {t('STAFF_MANAGEMENT.MEDICAL_STAFF')}</SelectItem>
                      <SelectItem value="Non medical staff">📋 {t('STAFF_MANAGEMENT.NON_MEDICAL_STAFF')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-600">{t('STAFF_MANAGEMENT.CHOOSE_PRIMARY_ROLE')}</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="department" className="text-sm font-medium text-gray-700">
                    Department
                  </Label>
                  <Select onValueChange={(value) => handleInputChange('department', value)}>
                    <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                      <SelectValue placeholder={t('STAFF_MANAGEMENT.SELECT_DEPARTMENT')} />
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
                  <p className="text-xs text-gray-600">{t('STAFF_MANAGEMENT.CHOOSE_PRIMARY_DEPARTMENT')}</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="specialization" className="text-sm font-medium text-gray-700">
                  Specialization
                </Label>
                <Input
                  id="specialization"
                  type="text"
                  value={formData.specialization}
                  onChange={(e) => handleInputChange('specialization', e.target.value)}
                  placeholder={t('STAFF_MANAGEMENT.ENTER_SPECIALIZATION')}
                  className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
                <p className="text-xs text-gray-600">{t('STAFF_MANAGEMENT.SPECIALIZATION_DESCRIPTION')}</p>
              </div>
            </ModernFormSection>
            
            <ModernFormSection title={t('FORMS.PROFESSIONAL_BACKGROUND')} icon={User}>
              <div className="space-y-2">
                <Label htmlFor="bio" className="text-sm font-medium text-gray-700">
                  Professional Bio
                </Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  placeholder={t('STAFF_MANAGEMENT.ENTER_BIO')}
                  rows={4}
                  className="border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none"
                />
                <p className="text-xs text-gray-600">{t('STAFF_MANAGEMENT.BIO_DESCRIPTION')}</p>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Login Credentials */}
        <ModernSectionCard 
          title={t('FORMS.SYSTEM_ACCESS_SECURITY')}
          description={t('STAFF_MANAGEMENT.SECURITY_DESCRIPTION')}
          icon={Shield}
        >
          <div className="p-6 space-y-6">
            <ModernFormSection title={t('FORMS.CREDENTIAL_GENERATION')} icon={Key}>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    <Switch
                      checked={formData.generateCredentials}
                      onCheckedChange={(checked) => handleInputChange('generateCredentials', checked)}
                      className="data-[state=checked]:bg-blue-600"
                    />
                    <div>
                      <Label className="text-sm font-semibold text-gray-900">{t('STAFF_MANAGEMENT.GENERATE_CREDENTIALS')}</Label>
                      <p className="text-xs text-gray-600 mt-1">
                        Automatically create secure username and password for system access
                      </p>
                    </div>
                  </div>
                  {formData.generateCredentials && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={generateCredentials}
                      disabled={!formData.firstName || !formData.lastName}
                      className="h-9 px-4 border-2 border-blue-300 hover:border-blue-400 bg-white hover:bg-blue-50 text-blue-700 font-medium transition-all duration-200"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Generate New
                    </Button>
                  )}
                </div>
                
                {!formData.generateCredentials && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      <span className="text-sm font-medium text-amber-800">
                        Manual credential setup required
                      </span>
                    </div>
                    <p className="text-xs text-amber-700 mt-2">
                      You'll need to manually provide login credentials to the staff member after account creation.
                    </p>
                  </div>
                )}
              </div>
            </ModernFormSection>
            
            {formData.generateCredentials && (
              <ModernFormSection title={t('FORMS.GENERATED_CREDENTIALS')} icon={Shield}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-sm font-medium text-gray-700">
                      Username
                    </Label>
                    <Input
                      id="username"
                      type="text"
                      value={formData.username}
                      onChange={(e) => handleInputChange('username', e.target.value)}
                      placeholder={t('STAFF_MANAGEMENT.USERNAME_PLACEHOLDER')}
                      className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                      readOnly={!formData.username}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                      Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={formData.password}
                        onChange={(e) => handleInputChange('password', e.target.value)}
                        placeholder="Click 'Generate New' to create password"
                        className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 pr-12"
                        readOnly={!formData.password}
                      />
                      {formData.password && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-1 top-1 h-9 w-9 p-0 hover:bg-gray-100 rounded-md"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </ModernFormSection>
            )}
            
            {formData.generateCredentials && formData.username && formData.password && (
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg p-6">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <Key className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-amber-900 mb-2">🔐 Important: Save These Credentials</h4>
                    <div className="space-y-2 text-sm text-amber-800">
                      <p>
                        <strong>✅ Username:</strong> {formData.username}
                      </p>
                      <p>
                        <strong>🔑 Password:</strong> {showPassword ? formData.password : '••••••••••••'}
                      </p>
                    </div>
                    <div className="mt-4 p-3 bg-amber-100 rounded-lg">
                      <p className="text-xs text-amber-800 font-medium">
                        📋 <strong>Next Steps:</strong> After creating the account, securely share these credentials with the staff member. 
                        They will need both the username and password to access the clinic management system.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ModernSectionCard>

        {/* Modern Actions */}
        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-gray-200">
          <OptimizedLink href="/staff">
            <Button 
              variant="outline" 
              type="button"
              className="w-full sm:w-auto h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
            >
              Cancel
            </Button>
          </OptimizedLink>
          {createdUserId ? (
            <Button 
              type="button" 
              onClick={handleFinish}
              className="w-full sm:w-auto h-11 px-8 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Finish & Go to Staff List
            </Button>
          ) : (
            <Button 
              type="submit" 
              disabled={isLoading}
              className="w-full sm:w-auto h-11 px-8 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Staff Member...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Create Staff Member
                </>
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}