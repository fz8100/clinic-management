"use client";

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Settings, 
  FileText, 
  Bell, 
  Palette, 
  Globe, 
  Shield, 
  User,
  Zap,
  Plus,
  Star,
  ArrowRight,
  Building2,
  Clock,
  Package,
  ShoppingCart
} from 'lucide-react';
import Link from 'next/link';

interface SettingsTile {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  actions?: {
    label: string;
    href: string;
    icon: React.ReactNode;
  }[];
  href?: string;
}

export default function SettingsPage() {
  const settingsTiles: SettingsTile[] = [
    {
      id: 'soap',
      title: 'SOAP Templates',
      description: 'Create and manage structured SOAP note templates for consistent documentation',
      icon: <FileText className="h-8 w-8" />,
      color: 'bg-blue-500',
      actions: [
        {
          label: 'Create New Template',
          href: '/settings/soap-templates/create',
          icon: <Plus className="h-4 w-4" />
        },
        {
          label: 'Choose Default Template',
          href: '/settings/soap-templates/default',
          icon: <Star className="h-4 w-4" />
        }
      ]
    },
    {
      id: 'account',
      title: 'Account Details',
      description: 'Manage your clinic business information and operating hours',
      icon: <Building2 className="h-8 w-8" />,
      color: 'bg-emerald-500',
      actions: [
        {
          label: 'Business Details',
          href: '/settings/business-details',
          icon: <Building2 className="h-4 w-4" />
        },
        {
          label: 'Operating Hours',
          href: '/settings/operating-hours',
          icon: <Clock className="h-4 w-4" />
        }
      ]
    },
    {
      id: 'clinic-offerings',
      title: 'Clinic Offerings',
      description: 'Configure inventory categories and consultation types for your clinic',
      icon: <Package className="h-8 w-8" />,
      color: 'bg-teal-500',
      actions: [
        {
          label: 'Configure Inventory Categories',
          href: '/settings/inventory-categories',
          icon: <Package className="h-4 w-4" />
        },
        {
          label: 'Configure Consultation Types',
          href: '/settings/consultation-types',
          icon: <ShoppingCart className="h-4 w-4" />
        }
      ]
    },
    {
      id: 'profile',
      title: 'Profile & Account',
      description: 'Manage your personal profile information and account preferences',
      icon: <User className="h-8 w-8" />,
      color: 'bg-green-500',
      href: '/settings/profile'
    },
    {
      id: 'notifications',
      title: 'Notifications',
      description: 'Configure how and when you receive notifications and alerts',
      icon: <Bell className="h-8 w-8" />,
      color: 'bg-yellow-500',
      href: '/settings/notifications'
    },
    {
      id: 'appearance',
      title: 'Appearance & Theme',
      description: 'Customize the visual appearance and theme of your workspace',
      icon: <Palette className="h-8 w-8" />,
      color: 'bg-purple-500',
      href: '/settings/appearance'
    },
    {
      id: 'language',
      title: 'Language & Locale',
      description: 'Set your preferred language, timezone, and regional settings',
      icon: <Globe className="h-8 w-8" />,
      color: 'bg-indigo-500',
      href: '/settings/language'
    },
    {
      id: 'privacy',
      title: 'Privacy & Security',
      description: 'Manage your privacy settings, security preferences, and data handling',
      icon: <Shield className="h-8 w-8" />,
      color: 'bg-red-500',
      href: '/settings/privacy'
    },
    {
      id: 'integrations',
      title: 'Integrations',
      description: 'Connect with third-party applications and external services',
      icon: <Zap className="h-8 w-8" />,
      color: 'bg-orange-500',
      href: '/settings/integrations'
    }
  ];

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Settings className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        </div>
        <p className="text-gray-600 text-lg">
          Customize your experience and manage your account preferences
        </p>
      </div>

      {/* Settings Tiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {settingsTiles.map((tile) => (
          <Card key={tile.id} className="group hover:shadow-lg transition-all duration-200 border-0 shadow-md">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between">
                <div className={`p-3 rounded-lg ${tile.color} text-white mb-4`}>
                  {tile.icon}
                </div>
                {tile.href && (
                  <ArrowRight className="h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
                )}
              </div>
              <CardTitle className="text-xl font-semibold text-gray-900">
                {tile.title}
              </CardTitle>
              <CardDescription className="text-gray-600 leading-relaxed">
                {tile.description}
              </CardDescription>
            </CardHeader>
            
            <CardContent className="pt-0">
              {tile.actions ? (
                <div className="space-y-2">
                  {tile.actions.map((action, index) => (
                    <Link key={index} href={action.href}>
                      <Button 
                        variant="outline" 
                        className="w-full justify-start group/btn hover:bg-gray-50"
                      >
                        <div className="flex items-center gap-2">
                          {action.icon}
                          <span>{action.label}</span>
                        </div>
                        <ArrowRight className="h-4 w-4 ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                      </Button>
                    </Link>
                  ))}
                </div>
              ) : tile.href ? (
                <Link href={tile.href}>
                  <Button className="w-full group/btn">
                    <span>Configure</span>
                    <ArrowRight className="h-4 w-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              ) : (
                <Button variant="secondary" disabled className="w-full">
                  Coming Soon
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions Section */}
      <div className="mt-12">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">View All Templates</p>
                  <p className="text-sm text-gray-600">Browse existing templates</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Settings className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">System Preferences</p>
                  <p className="text-sm text-gray-600">Global system settings</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <User className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Account Summary</p>
                  <p className="text-sm text-gray-600">View account details</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Zap className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Connected Apps</p>
                  <p className="text-sm text-gray-600">Manage integrations</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}