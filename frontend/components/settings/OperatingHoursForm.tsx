"use client";

import React, { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/useToast';
import { 
  useGetClinicConfigurationQuery, 
  useUpdateOperatingHoursMutation,
  selectOperatingHours,
  type UpdateOperatingHoursRequest,
  type DayHours
} from '@/store/api/clinicConfigurationApi';
import { 
  Clock, 
  Calendar,
  Save,
  Loader2,
  Info
} from 'lucide-react';

const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;

const dayHoursSchema = z.object({
  enabled: z.boolean(),
  openTime: z.string(),
  closeTime: z.string()
}).refine((data) => {
  // Skip validation when day is closed
  if (!data.enabled) return true;
  
  // Validate openTime format only when enabled
  return timeRegex.test(data.openTime);
}, {
  message: "Invalid time format (HH:mm)",
  path: ["openTime"]
}).refine((data) => {
  // Skip validation when day is closed
  if (!data.enabled) return true;
  
  // Validate closeTime format only when enabled
  return timeRegex.test(data.closeTime);
}, {
  message: "Invalid time format (HH:mm)",
  path: ["closeTime"]
}).refine((data) => {
  // Skip validation when day is closed
  if (!data.enabled) return true;
  
  // Validate opening before closing only when enabled
  const openMinutes = parseInt(data.openTime.split(':')[0]) * 60 + parseInt(data.openTime.split(':')[1]);
  const closeMinutes = parseInt(data.closeTime.split(':')[0]) * 60 + parseInt(data.closeTime.split(':')[1]);
  
  return openMinutes < closeMinutes;
}, {
  message: "Opening time must be before closing time",
  path: ["closeTime"]
});

const operatingHoursSchema = z.object({
  hours: z.object({
    monday: dayHoursSchema,
    tuesday: dayHoursSchema,
    wednesday: dayHoursSchema,
    thursday: dayHoursSchema,
    friday: dayHoursSchema,
    saturday: dayHoursSchema,
    sunday: dayHoursSchema
  }),
  timezone: z.string().optional()
});

type OperatingHoursFormData = z.infer<typeof operatingHoursSchema>;

const daysOfWeek = [
  { key: 'monday' as const, label: 'Monday' },
  { key: 'tuesday' as const, label: 'Tuesday' },
  { key: 'wednesday' as const, label: 'Wednesday' },
  { key: 'thursday' as const, label: 'Thursday' },
  { key: 'friday' as const, label: 'Friday' },
  { key: 'saturday' as const, label: 'Saturday' },
  { key: 'sunday' as const, label: 'Sunday' }
];

const timezones = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HT)' },
];

export default function OperatingHoursForm() {
  const { toast } = useToast();
  const { data: configData, isLoading: isLoadingHours, error: loadError } = useGetClinicConfigurationQuery();
  const [updateOperatingHours, { isLoading: isSaving }] = useUpdateOperatingHoursMutation();
  
  const operatingHoursData = selectOperatingHours(configData);

  const form = useForm<OperatingHoursFormData>({
    resolver: zodResolver(operatingHoursSchema),
    defaultValues: {
      hours: {
        monday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
        tuesday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
        wednesday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
        thursday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
        friday: { enabled: true, openTime: '09:00', closeTime: '17:00' },
        saturday: { enabled: false, openTime: '09:00', closeTime: '17:00' },
        sunday: { enabled: false, openTime: '09:00', closeTime: '17:00' }
      },
      timezone: 'America/New_York'
    }
  });

  // Pre-populate form with existing data
  useEffect(() => {
    if (operatingHoursData) {
      form.reset({
        hours: operatingHoursData.hours,
        timezone: operatingHoursData.timezone || 'America/New_York'
      });
    }
  }, [operatingHoursData, form]);

  const onSubmit = async (data: OperatingHoursFormData) => {
    try {
      await updateOperatingHours(data as UpdateOperatingHoursRequest).unwrap();
      toast.success("Operating hours saved successfully. Changes will be reflected in calendar views.");
    } catch (error: any) {
      console.error('Save operating hours error:', error);
      const errorMessage = error?.data?.message || "Failed to save operating hours. Please try again.";
      toast.error(errorMessage);
    }
  };

  const copyToAllDays = (dayKey: keyof OperatingHoursFormData['hours']) => {
    try {
      const sourceDay = form.getValues(`hours.${dayKey}`);
      const sourceDayLabel = daysOfWeek.find(d => d.key === dayKey)?.label;
      
      if (!sourceDayLabel) {
        toast.error("Invalid day selected for copying");
        return;
      }
      
      // Batch form updates to prevent race conditions
      const updates: Record<string, any> = {};
      daysOfWeek.forEach((day) => {
        if (day.key !== dayKey) {
          updates[`hours.${day.key}.openTime`] = sourceDay.openTime;
          updates[`hours.${day.key}.closeTime`] = sourceDay.closeTime;
          updates[`hours.${day.key}.enabled`] = sourceDay.enabled;
        }
      });
      
      // Apply all updates at once
      Object.entries(updates).forEach(([path, value]) => {
        form.setValue(path as any, value);
      });
      
      toast.success(`${sourceDayLabel}'s hours have been copied to all other days.`);
    } catch (error) {
      console.error('Copy hours error:', error);
      toast.error("Failed to copy hours. Please try again.");
    }
  };

  if (isLoadingHours) {
    return (
      <Card className="max-w-4xl mx-auto">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading operating hours...</span>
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
            Failed to load operating hours. Please refresh the page.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Clock className="h-6 w-6 text-blue-600" />
          <div>
            <CardTitle>Operating Hours</CardTitle>
            <CardDescription>
              Set your clinic's operating hours. Calendar views will only show time slots within these hours.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-blue-800 mb-1">How operating hours affect your calendar:</p>
              <ul className="text-blue-700 space-y-1">
                <li>• Calendar views will only show time slots within your operating hours</li>
                <li>• Appointments can only be scheduled during enabled days and hours</li>
                <li>• Staff availability will be limited to operating hours</li>
              </ul>
            </div>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Timezone Selection */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-semibold">Timezone</h3>
            </div>
            
            <div>
              <Label htmlFor="timezone">Timezone</Label>
              <select
                id="timezone"
                {...form.register('timezone')}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {timezones.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Separator />

          {/* Daily Hours */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-semibold">Daily Operating Hours</h3>
            </div>
            
            <div className="space-y-4">
              {daysOfWeek.map((day) => (
                <div key={day.key} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                  <div className="w-24">
                    <span className="font-medium">{day.label}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={form.watch(`hours.${day.key}.enabled`)}
                      onCheckedChange={(checked) => {
                        form.setValue(`hours.${day.key}.enabled`, checked);
                      }}
                    />
                    <span className="text-sm text-gray-600">
                      {form.watch(`hours.${day.key}.enabled`) ? 'Open' : 'Closed'}
                    </span>
                  </div>
                  
                  {form.watch(`hours.${day.key}.enabled`) && (
                    <>
                      <div className="flex items-center gap-2">
                        <Label className="text-sm">From:</Label>
                        <Input
                          type="time"
                          {...form.register(`hours.${day.key}.openTime`)}
                          className="w-32"
                        />
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Label className="text-sm">To:</Label>
                        <Input
                          type="time"
                          {...form.register(`hours.${day.key}.closeTime`)}
                          className="w-32"
                        />
                      </div>
                      
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyToAllDays(day.key)}
                        className="ml-auto"
                      >
                        Copy to All
                      </Button>
                    </>
                  )}
                  
                  {/* Display validation errors */}
                  {form.formState.errors.hours?.[day.key]?.closeTime && (
                    <div className="text-sm text-red-600 ml-auto">
                      {form.formState.errors.hours[day.key]?.closeTime?.message}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium mb-3">Quick Actions</h4>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  try {
                    daysOfWeek.slice(0, 5).forEach((day) => { // Monday to Friday
                      form.setValue(`hours.${day.key}.enabled`, true);
                      form.setValue(`hours.${day.key}.openTime`, '09:00');
                      form.setValue(`hours.${day.key}.closeTime`, '17:00');
                    });
                    daysOfWeek.slice(5).forEach((day) => { // Saturday and Sunday
                      form.setValue(`hours.${day.key}.enabled`, false);
                    });
                    toast.success("Applied standard business hours (9 AM - 5 PM, Monday-Friday).");
                  } catch (error) {
                    console.error('Set standard hours error:', error);
                    toast.error("Failed to apply standard hours. Please try again.");
                  }
                }}
              >
                Standard Business Hours (9 AM - 5 PM, Mon-Fri)
              </Button>
              
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  try {
                    daysOfWeek.forEach((day) => {
                      form.setValue(`hours.${day.key}.enabled`, true);
                      form.setValue(`hours.${day.key}.openTime`, '08:00');
                      form.setValue(`hours.${day.key}.closeTime`, '20:00');
                    });
                    toast.success("Applied extended hours (8 AM - 8 PM, daily).");
                  } catch (error) {
                    console.error('Set extended hours error:', error);
                    toast.error("Failed to apply extended hours. Please try again.");
                  }
                }}
              >
                Extended Hours (8 AM - 8 PM, Daily)
              </Button>
              
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  try {
                    daysOfWeek.forEach((day) => {
                      form.setValue(`hours.${day.key}.enabled`, false);
                    });
                    toast.success("Closed all days. Remember to set your operating hours before saving.");
                  } catch (error) {
                    console.error('Close all days error:', error);
                    toast.error("Failed to close all days. Please try again.");
                  }
                }}
              >
                Close All Days
              </Button>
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
                  Save Operating Hours
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}