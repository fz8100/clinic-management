"use client";

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/useToast';
import { 
  useGetClinicConfigurationQuery, 
  useUpdateBusinessDetailsMutation,
  selectBusinessDetails,
  type UpdateBusinessDetailsRequest 
} from '@/store/api/clinicConfigurationApi';
import { 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Globe, 
  CreditCard, 
  Palette,
  Save,
  Loader2
} from 'lucide-react';

const businessDetailsSchema = z.object({
  businessName: z.string().min(1, 'Business name is required').max(100, 'Business name must be less than 100 characters'),
  address: z.object({
    street: z.string().max(200, 'Street address must be less than 200 characters').optional().or(z.literal('')),
    city: z.string().max(100, 'City must be less than 100 characters').optional().or(z.literal('')),
    state: z.string().max(100, 'State must be less than 100 characters').optional().or(z.literal('')),
    zipCode: z.string().max(20, 'ZIP code must be less than 20 characters').optional().or(z.literal('')),
    country: z.string().optional()
  }),
  contact: z.object({
    phone: z.string().max(20, 'Phone must be less than 20 characters').optional().or(z.literal('')),
    email: z.string().email('Invalid email format').optional().or(z.literal('')),
    website: z.string().url('Invalid website URL').optional().or(z.literal(''))
  }),
  taxInfo: z.object({
    taxId: z.string().max(50, 'Tax ID must be less than 50 characters').optional().or(z.literal('')),
    businessType: z.string().max(100, 'Business type must be less than 100 characters').optional().or(z.literal(''))
  }),
  branding: z.object({
    logo: z.string().url('Invalid logo URL').optional().or(z.literal('')),
    colors: z.object({
      primary: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid hex color').optional(),
      secondary: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid hex color').optional()
    })
  })
});

type BusinessDetailsFormData = z.infer<typeof businessDetailsSchema>;

const countries = [
  { value: 'US', label: 'United States' },
  { value: 'CA', label: 'Canada' },
  { value: 'MX', label: 'Mexico' },
  { value: 'UK', label: 'United Kingdom' },
  { value: 'AU', label: 'Australia' }
];

export default function BusinessDetailsForm() {
  const { toast } = useToast();
  const { data: configData, isLoading: isLoadingDetails, error: loadError } = useGetClinicConfigurationQuery();
  const [updateBusinessDetails, { isLoading: isSaving }] = useUpdateBusinessDetailsMutation();
  
  const businessDetailsData = selectBusinessDetails(configData);

  const form = useForm<BusinessDetailsFormData>({
    resolver: zodResolver(businessDetailsSchema),
    defaultValues: {
      businessName: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: 'US'
      },
      contact: {
        phone: '',
        email: '',
        website: ''
      },
      taxInfo: {
        taxId: '',
        businessType: ''
      },
      branding: {
        logo: '',
        colors: {
          primary: '#3b82f6',
          secondary: '#64748b'
        }
      }
    }
  });

  // Pre-populate form with existing data
  useEffect(() => {
    if (businessDetailsData) {
      form.reset({
        businessName: businessDetailsData.businessName || '',
        address: {
          street: businessDetailsData.address?.street || '',
          city: businessDetailsData.address?.city || '',
          state: businessDetailsData.address?.state || '',
          zipCode: businessDetailsData.address?.zipCode || '',
          country: businessDetailsData.address?.country || 'US'
        },
        contact: {
          phone: businessDetailsData.contact?.phone || '',
          email: businessDetailsData.contact?.email || '',
          website: businessDetailsData.contact?.website || ''
        },
        taxInfo: {
          taxId: businessDetailsData.taxInfo?.taxId || '',
          businessType: businessDetailsData.taxInfo?.businessType || ''
        },
        branding: {
          logo: businessDetailsData.branding?.logo || '',
          colors: {
            primary: businessDetailsData.branding?.colors?.primary || '#3b82f6',
            secondary: businessDetailsData.branding?.colors?.secondary || '#64748b'
          }
        }
      });
    }
  }, [businessDetailsData, form]);

  const onSubmit = async (data: BusinessDetailsFormData) => {
    try {
      await updateBusinessDetails(data as UpdateBusinessDetailsRequest).unwrap();
      toast.success("Business details saved successfully. They will be used in invoices.");
    } catch (error: any) {
      console.error('Save business details error:', error);
      const errorMessage = error?.data?.message || "Failed to save business details. Please try again.";
      toast.error(errorMessage);
    }
  };

  if (isLoadingDetails) {
    return (
      <Card className="max-w-4xl mx-auto">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading business details...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loadError) {
    return (
      <Card className="max-w-4xl mx-auto">
        <CardContent className="p-8">
          <div className="text-center text-red-600">
            Failed to load business details. Please refresh the page.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6 text-blue-600" />
          <div>
            <CardTitle>Business Details</CardTitle>
            <CardDescription>
              Configure your clinic's business information for invoices and official documents
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-8">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Basic Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-semibold">Basic Information</h3>
            </div>
            
            <div className="grid gap-4">
              <div>
                <Label htmlFor="businessName">Business Name *</Label>
                <Input
                  id="businessName"
                  {...form.register('businessName')}
                  placeholder="Enter your clinic or business name"
                />
                {form.formState.errors.businessName && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.businessName.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Address Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-semibold">Address Information</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="street">Street Address</Label>
                <Input
                  id="street"
                  {...form.register('address.street')}
                  placeholder="123 Main Street"
                />
              </div>
              
              <div>
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  {...form.register('address.city')}
                  placeholder="City"
                />
              </div>
              
              <div>
                <Label htmlFor="state">State/Province</Label>
                <Input
                  id="state"
                  {...form.register('address.state')}
                  placeholder="State or Province"
                />
              </div>
              
              <div>
                <Label htmlFor="zipCode">ZIP/Postal Code</Label>
                <Input
                  id="zipCode"
                  {...form.register('address.zipCode')}
                  placeholder="12345"
                />
              </div>
              
              <div>
                <Label htmlFor="country">Country</Label>
                <select
                  id="country"
                  {...form.register('address.country')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {countries.map((country) => (
                    <option key={country.value} value={country.value}>
                      {country.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <Separator />

          {/* Contact Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Phone className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-semibold">Contact Information</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  {...form.register('contact.phone')}
                  placeholder="(555) 123-4567"
                />
              </div>
              
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  {...form.register('contact.email')}
                  placeholder="info@example.com"
                />
                {form.formState.errors.contact?.email && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.contact.email.message}
                  </p>
                )}
              </div>
              
              <div className="md:col-span-2">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  {...form.register('contact.website')}
                  placeholder="https://www.example.com"
                />
                {form.formState.errors.contact?.website && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.contact.website.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Tax Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-semibold">Tax Information</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="taxId">Tax ID / EIN</Label>
                <Input
                  id="taxId"
                  {...form.register('taxInfo.taxId')}
                  placeholder="12-3456789"
                />
              </div>
              
              <div>
                <Label htmlFor="businessType">Business Type</Label>
                <Input
                  id="businessType"
                  {...form.register('taxInfo.businessType')}
                  placeholder="LLC, Corporation, Partnership, etc."
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Branding */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-semibold">Branding</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="logo">Logo URL</Label>
                <Input
                  id="logo"
                  {...form.register('branding.logo')}
                  placeholder="https://example.com/logo.png"
                />
                {form.formState.errors.branding?.logo && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.branding.logo.message}
                  </p>
                )}
              </div>
              
              <div>
                <Label htmlFor="primaryColor">Primary Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="primaryColor"
                    type="color"
                    {...form.register('branding.colors.primary')}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    {...form.register('branding.colors.primary')}
                    placeholder="#3b82f6"
                    className="flex-1"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="secondaryColor">Secondary Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="secondaryColor"
                    type="color"
                    {...form.register('branding.colors.secondary')}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    {...form.register('branding.colors.secondary')}
                    placeholder="#64748b"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end pt-6">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Business Details
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}