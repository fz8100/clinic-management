'use client';

import React, { useState, useRef } from 'react';
import { ArrowLeft, UserPlus, Save, Upload, Key, RefreshCw, Eye, EyeOff } from 'lucide-react';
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
import Link from 'next/link';

export default function CreateStaffPage() {
  const router = useRouter();
  const { toast } = useToast();
  const clinicId = useAppSelector(selectUserClinic);
  const [createStaff, { isLoading }] = useCreateStaffMutation();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    role: 'staff',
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
    
    if (!formData.firstName || !formData.lastName || !formData.email) {
      toast.error('Please fill in all required fields');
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
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link href="/clinic-admin/staff">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Staff
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Add New Staff Member</h1>
          <p className="text-muted-foreground">
            Create a new staff member account for your clinic.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              Personal Information
            </CardTitle>
            <CardDescription>
              Basic information about the staff member.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  placeholder="Enter first name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange('lastName', e.target.value)}
                  placeholder="Enter last name"
                  required
                />
              </div>
            </div>
            
            {/* Profile Image */}
            {createdUserId ? (
              <ImageUpload
                onImageUploaded={handleImageUploaded}
                uploadEndpoint={`/api/staff-images/upload/${createdUserId}`}
                maxSizeMB={5}
                label="Profile Image"
              />
            ) : (
              <div className="space-y-2">
                <Label>Profile Image</Label>
                <div className="p-4 border rounded-lg bg-muted/50 text-center text-sm text-muted-foreground">
                  Profile image can be uploaded after creating the staff member
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="staff@clinic.com"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phoneNumber">Phone Number</Label>
              <Input
                id="phoneNumber"
                type="tel"
                value={formData.phoneNumber}
                onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                placeholder="(555) 123-4567"
              />
            </div>
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card>
          <CardHeader>
            <CardTitle>Professional Information</CardTitle>
            <CardDescription>
              Role and department details for the staff member.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Select onValueChange={(value) => handleInputChange('department', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General Medicine</SelectItem>
                    <SelectItem value="cardiology">Cardiology</SelectItem>
                    <SelectItem value="pediatrics">Pediatrics</SelectItem>
                    <SelectItem value="orthopedics">Orthopedics</SelectItem>
                    <SelectItem value="dermatology">Dermatology</SelectItem>
                    <SelectItem value="nursing">Nursing</SelectItem>
                    <SelectItem value="administration">Administration</SelectItem>
                    <SelectItem value="support">Support Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="specialization">Specialization</Label>
                <Input
                  id="specialization"
                  type="text"
                  value={formData.specialization}
                  onChange={(e) => handleInputChange('specialization', e.target.value)}
                  placeholder="e.g., Cardiologist, Registered Nurse"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="bio">Professional Bio</Label>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) => handleInputChange('bio', e.target.value)}
                placeholder="Brief description of experience, qualifications, and expertise..."
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Login Credentials */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="w-5 h-5" />
              Login Credentials
            </CardTitle>
            <CardDescription>
              Generate login credentials for the staff member to access the system.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center space-x-3">
                <Switch
                  checked={formData.generateCredentials}
                  onCheckedChange={(checked) => handleInputChange('generateCredentials', checked)}
                />
                <div>
                  <Label className="text-sm font-medium">Generate Login Credentials</Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically create username and password for system access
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
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Generate
                </Button>
              )}
            </div>
            
            {formData.generateCredentials && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    type="text"
                    value={formData.username}
                    onChange={(e) => handleInputChange('username', e.target.value)}
                    placeholder="Generated username"
                    readOnly={!formData.username}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      placeholder="Generated password"
                      readOnly={!formData.password}
                    />
                    {formData.password && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {formData.generateCredentials && formData.username && formData.password && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start space-x-2">
                  <Key className="w-4 h-4 text-yellow-600 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-yellow-800">Important: Save these credentials</p>
                    <p className="text-yellow-600 mt-1">
                      Make sure to securely share these login credentials with the staff member. 
                      They will need these to access the system.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end space-x-4">
          <Link href="/clinic-admin/staff">
            <Button variant="outline" type="button">
              Cancel
            </Button>
          </Link>
          {createdUserId ? (
            <Button type="button" onClick={handleFinish}>
              <Save className="w-4 h-4 mr-2" />
              Finish & Go to Staff List
            </Button>
          ) : (
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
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