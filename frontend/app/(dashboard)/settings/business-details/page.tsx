"use client";

import BusinessDetailsForm from '@/components/settings/BusinessDetailsForm';

export default function BusinessDetailsPage() {
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Business Details</h1>
        <p className="text-gray-600 mt-1">
          Configure your clinic's business information for invoices and official documents
        </p>
      </div>
      
      <BusinessDetailsForm />
    </div>
  );
}