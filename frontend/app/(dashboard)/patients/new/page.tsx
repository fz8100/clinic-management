'use client';

import React, { useState } from 'react';
import { ArrowLeft, UserPlus, Save, Heart, User, Phone, Shield, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCreatePatientMutation } from '@/store/api/patientsApi';
import { useToast } from '@/hooks/useToast';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/hooks/redux';
import { selectUserClinic } from '@/store/slices/authSlice';
import OptimizedLink from '@/components/navigation/OptimizedLink';
import { ModernPageHeader, ModernSectionCard, ModernFormSection } from '@/components/ui/modern/ModernComponents';
import { designSystem, getColorScheme } from '@/lib/designSystem';

export default function CreatePatientPage() {
  const router = useRouter();
  const { toast } = useToast();
  const clinicId = useAppSelector(selectUserClinic);
  const [createPatient, { isLoading }] = useCreatePatientMutation();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    emergencyContact: '',
    emergencyPhone: '',
    medicalHistory: '',
    allergies: '',
    clinicId: clinicId || '',
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.dateOfBirth) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const result = await createPatient({
        ...formData,
        clinicId: clinicId || '',
        gender: formData.gender as "male" | "female" | "other" | undefined,
      }).unwrap();

      toast.success('Patient registered successfully');
      router.push('/clinic-admin/patients');
    } catch (error: any) {
      toast.error(error.data?.message || 'Failed to register patient');
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      {/* Modern Header */}
      <ModernPageHeader
        title="Register New Patient"
        description="Add a new patient to your clinic's registry with complete medical and contact information"
        icon={UserPlus}
        variant="primary"
        breadcrumb={[
          { label: "Patient Management", href: "/clinic-admin/patients" },
          { label: "New Patient" }
        ]}
        actions={
          <OptimizedLink href="/clinic-admin/patients">
            <Button 
              variant="outline"
              className="h-11 px-6 border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 transition-all duration-200"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Patients
            </Button>
          </OptimizedLink>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Modern Personal Information */}
        <ModernSectionCard 
          title="Personal Information"
          description="Basic demographic and contact information for the new patient"
          icon={User}
        >
          <div className="p-6 space-y-6">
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
                    placeholder="Enter first name"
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
                    placeholder="Enter last name"
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    required
                  />
                </div>
              </div>
            </ModernFormSection>
            
            <ModernFormSection title="Contact Information" icon={Phone}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                    Email Address *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="patient@email.com"
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    required
                  />
                  <p className="text-xs text-gray-600">This will be used for appointment notifications and communications</p>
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
                    placeholder="(555) 123-4567"
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                  />
                  <p className="text-xs text-gray-600">Primary contact number for appointments and emergencies</p>
                </div>
              </div>
            </ModernFormSection>
            
            <ModernFormSection title="Demographics" icon={User}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth" className="text-sm font-medium text-gray-700">
                    Date of Birth *
                  </Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                    required
                  />
                  <p className="text-xs text-gray-600">Required for age calculations and medical records</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender" className="text-sm font-medium text-gray-700">
                    Gender
                  </Label>
                  <Select onValueChange={(value) => handleInputChange('gender', value)}>
                    <SelectTrigger className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">👨 Male</SelectItem>
                      <SelectItem value="female">👩 Female</SelectItem>
                      <SelectItem value="other">📋 Other</SelectItem>
                      <SelectItem value="prefer_not_to_say">😵 Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-600">Optional - helps with medical care considerations</p>
                </div>
              </div>
            </ModernFormSection>
            
            <ModernFormSection title="Address Information" icon={User}>
              <div className="space-y-2">
                <Label htmlFor="address" className="text-sm font-medium text-gray-700">
                  Home Address
                </Label>
                <Input
                  id="address"
                  type="text"
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  placeholder="Street address, city, state, zip code"
                  className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
                <p className="text-xs text-gray-600">Optional - used for billing and emergency contact purposes</p>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Emergency Contact */}
        <ModernSectionCard 
          title="Emergency Contact Information"
          description="Designated person to contact in case of medical emergencies or urgent situations"
          icon={Shield}
        >
          <div className="p-6 space-y-6">
            <ModernFormSection title="Emergency Contact Details" icon={Shield}>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <span className="text-sm font-medium text-amber-800">
                    Important: Emergency Contact Information
                  </span>
                </div>
                <p className="text-sm text-amber-700 mt-2">
                  This person will be contacted in case of medical emergencies when the patient cannot be reached.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="emergencyContact" className="text-sm font-medium text-gray-700">
                    Emergency Contact Name
                  </Label>
                  <Input
                    id="emergencyContact"
                    type="text"
                    value={formData.emergencyContact}
                    onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
                    placeholder="Full name of emergency contact"
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                  />
                  <p className="text-xs text-gray-600">Typically a family member or close friend</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyPhone" className="text-sm font-medium text-gray-700">
                    Emergency Phone Number
                  </Label>
                  <Input
                    id="emergencyPhone"
                    type="tel"
                    value={formData.emergencyPhone}
                    onChange={(e) => handleInputChange('emergencyPhone', e.target.value)}
                    placeholder="(555) 123-4567"
                    className="h-11 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                  />
                  <p className="text-xs text-gray-600">Must be available 24/7 for emergencies</p>
                </div>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Medical Information */}
        <ModernSectionCard 
          title="Medical Information"
          description="Medical history and allergy information critical for safe patient care"
          icon={Heart}
        >
          <div className="p-6 space-y-6">
            <ModernFormSection title="Medical History" icon={Heart}>
              <div className="space-y-2">
                <Label htmlFor="medicalHistory" className="text-sm font-medium text-gray-700">
                  Previous Medical History
                </Label>
                <Textarea
                  id="medicalHistory"
                  value={formData.medicalHistory}
                  onChange={(e) => handleInputChange('medicalHistory', e.target.value)}
                  placeholder="Include previous medical conditions, surgeries, hospitalizations, chronic illnesses, or any significant health events..."
                  rows={4}
                  className="border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none"
                />
                <p className="text-xs text-gray-600">Optional - Helps healthcare providers understand patient&apos;s medical background</p>
              </div>
            </ModernFormSection>
            
            <ModernFormSection title="Allergy Information" icon={AlertCircle}>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium text-red-800">
                    ⚠️ Critical Safety Information
                  </span>
                </div>
                <p className="text-sm text-red-700 mt-2">
                  Please list all known allergies to prevent dangerous reactions during treatment.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="allergies" className="text-sm font-medium text-gray-700">
                  Known Allergies
                </Label>
                <Textarea
                  id="allergies"
                  value={formData.allergies}
                  onChange={(e) => handleInputChange('allergies', e.target.value)}
                  placeholder="List all known allergies including: food allergies (nuts, shellfish), medication allergies (penicillin, aspirin), environmental allergies (latex, pollen), and any adverse reactions..."
                  rows={3}
                  className="border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none"
                />
                <p className="text-xs text-gray-600">If no known allergies, you can leave this field blank</p>
              </div>
            </ModernFormSection>
          </div>
        </ModernSectionCard>

        {/* Modern Actions */}
        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-gray-200">
          <OptimizedLink href="/clinic-admin/patients">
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
            className="w-full sm:w-auto h-11 px-8 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Registering Patient...
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 mr-2" />
                Register Patient
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}