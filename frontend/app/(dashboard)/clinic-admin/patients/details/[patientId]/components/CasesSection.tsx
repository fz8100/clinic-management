"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Plus,
  X,
  Edit,
  Save,
  Eye,
  Trash2,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { 
  useGetPatientCasesQuery, 
  useCreatePatientCaseMutation, 
  useUpdatePatientCaseMutation 
} from "@/store/api/patientCasesApi";

interface Case {
  id: string;
  caseName: string;
  type: string;
  includeCancelled: boolean;
  includeNoShow: boolean;
  referral: boolean;
  notes: string;
  appointments: any[];
  files: any[];
  createdDate: string;
  status: string;
  patientId: string;
}

interface CasesSectionProps {
  patient: any;
}

export default function CasesSection({ patient }: CasesSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  const [newCase, setNewCase] = useState<{
    caseName: string;
    type: string;
    includeCancelled: boolean;
    includeNoShow: boolean;
    referral: boolean;
    notes: string;
    appointments: any[];
    files: any[];
  }>({
    caseName: '',
    type: '',
    includeCancelled: false,
    includeNoShow: false,
    referral: false,
    notes: '',
    appointments: [],
    files: []
  });
  const { toast } = useToast();

  // Use the patient cases API
  const { data: casesData, isLoading } = useGetPatientCasesQuery(
    { patientId: patient.patientId },
    { skip: !patient?.patientId }
  );
  const [createCase, { isLoading: isCreating }] = useCreatePatientCaseMutation();
  const [updateCase, { isLoading: isUpdating }] = useUpdatePatientCaseMutation();

  const handleCreateCase = async () => {
    if (!newCase.caseName.trim()) {
      toast.error("Case name is required");
      return;
    }

    try {
      await createCase({
        patientId: patient.patientId,
        caseName: newCase.caseName,
        type: newCase.type,
        includeCancelled: newCase.includeCancelled,
        includeNoShow: newCase.includeNoShow,
        referral: newCase.referral,
        notes: newCase.notes,
        priority: 'medium'
      }).unwrap();

      setNewCase({
        caseName: '',
        type: '',
        includeCancelled: false,
        includeNoShow: false,
        referral: false,
        notes: '',
        appointments: [],
        files: []
      });
      setIsAdding(false);
      toast.success("Case created successfully");
    } catch (error: any) {
      toast.error(error.data?.error || "Failed to create case");
    }
  };

  const handleEditCase = async () => {
    if (!selectedCase) return;

    try {
      await updateCase({
        patientId: patient.patientId,
        caseId: selectedCase.id,
        data: {
          caseName: newCase.caseName,
          type: newCase.type,
          includeCancelled: newCase.includeCancelled,
          includeNoShow: newCase.includeNoShow,
          referral: newCase.referral,
          notes: newCase.notes
        }
      }).unwrap();

      setIsEditing(false);
      setSelectedCase(null);
      toast.success("Case updated successfully");
    } catch (error: any) {
      toast.error(error.data?.error || "Failed to update case");
    }
  };

  const startEditCase = (caseItem: Case) => {
    setNewCase({
      caseName: caseItem.caseName,
      type: caseItem.type,
      includeCancelled: caseItem.includeCancelled,
      includeNoShow: caseItem.includeNoShow,
      referral: caseItem.referral,
      notes: caseItem.notes,
      appointments: caseItem.appointments || [],
      files: caseItem.files || []
    });
    setIsEditing(true);
  };

  if (selectedCase) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{selectedCase.caseName}</CardTitle>
            <CardDescription>Case Details</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => startEditCase(selectedCase)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedCase(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Case Name *</Label>
                  <Input
                    value={newCase.caseName}
                    onChange={(e) => setNewCase(prev => ({ ...prev, caseName: e.target.value }))}
                    placeholder="Enter case name"
                  />
                </div>
                <div>
                  <Label>Type</Label>
                  <Input
                    value={newCase.type}
                    onChange={(e) => setNewCase(prev => ({ ...prev, type: e.target.value }))}
                    placeholder="Enter case type"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="edit-cancelled"
                    checked={newCase.includeCancelled}
                    onChange={(e) => setNewCase(prev => ({ ...prev, includeCancelled: e.target.checked }))}
                  />
                  <Label htmlFor="edit-cancelled">Include cancelled appointments</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="edit-noshow"
                    checked={newCase.includeNoShow}
                    onChange={(e) => setNewCase(prev => ({ ...prev, includeNoShow: e.target.checked }))}
                  />
                  <Label htmlFor="edit-noshow">Include no-show appointments</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="edit-referral"
                    checked={newCase.referral}
                    onChange={(e) => setNewCase(prev => ({ ...prev, referral: e.target.checked }))}
                  />
                  <Label htmlFor="edit-referral">Referral case</Label>
                </div>
              </div>

              <div>
                <Label>Notes</Label>
                <Textarea
                  value={newCase.notes}
                  onChange={(e) => setNewCase(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes about the case"
                  rows={4}
                />
              </div>

              <div className="flex gap-2">
                <Button onClick={handleEditCase}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
                <Button variant="outline" onClick={() => setIsEditing(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Case Type</Label>
                  <p className="text-sm">{selectedCase.type || 'Not specified'}</p>
                </div>
                <div>
                  <Label>Status</Label>
                  <p className="text-sm">{selectedCase.status}</p>
                </div>
                <div>
                  <Label>Referral</Label>
                  <p className="text-sm">{selectedCase.referral ? 'Yes' : 'No'}</p>
                </div>
                <div>
                  <Label>Created</Label>
                  <p className="text-sm">{new Date(selectedCase.createdDate).toLocaleDateString()}</p>
                </div>
              </div>
              {selectedCase.notes && (
                <div>
                  <Label>Notes</Label>
                  <div className="mt-2 p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm whitespace-pre-wrap">{selectedCase.notes}</p>
                  </div>
                </div>
              )}
              {selectedCase.appointments && selectedCase.appointments.length > 0 && (
                <div>
                  <Label>Associated Appointments</Label>
                  <div className="mt-2 space-y-2">
                    {selectedCase.appointments.map((apt: any, index: number) => (
                      <div key={index} className="p-2 border rounded text-sm">
                        {apt.type} - {new Date(apt.date).toLocaleDateString()}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {selectedCase.files && selectedCase.files.length > 0 && (
                <div>
                  <Label>Case Files</Label>
                  <div className="mt-2 space-y-2">
                    {selectedCase.files.map((file: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded text-sm">
                        <span>{file.name}</span>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Cases</CardTitle>
          <CardDescription>Patient cases and treatments</CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsAdding(!isAdding)}
        >
          {isAdding ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          {isAdding ? 'Cancel' : 'Create Case'}
        </Button>
      </CardHeader>
      <CardContent>
        {isAdding && (
          <div className="space-y-4 p-4 border rounded-lg mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Case Name *</Label>
                <Input
                  value={newCase.caseName}
                  onChange={(e) => setNewCase(prev => ({ ...prev, caseName: e.target.value }))}
                  placeholder="Enter case name"
                />
              </div>
              <div>
                <Label>Type</Label>
                <Input
                  value={newCase.type}
                  onChange={(e) => setNewCase(prev => ({ ...prev, type: e.target.value }))}
                  placeholder="Enter case type"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="cancelled-yes"
                  checked={newCase.includeCancelled}
                  onChange={(e) => setNewCase(prev => ({ ...prev, includeCancelled: e.target.checked }))}
                />
                <Label htmlFor="cancelled-yes">Include cancelled appointments</Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="noshow-yes"
                  checked={newCase.includeNoShow}
                  onChange={(e) => setNewCase(prev => ({ ...prev, includeNoShow: e.target.checked }))}
                />
                <Label htmlFor="noshow-yes">Include no-show appointments</Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="referral-yes"
                  checked={newCase.referral}
                  onChange={(e) => setNewCase(prev => ({ ...prev, referral: e.target.checked }))}
                />
                <Label htmlFor="referral-yes">Referral case</Label>
              </div>
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea
                value={newCase.notes}
                onChange={(e) => setNewCase(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Additional notes about the case"
                rows={4}
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={handleCreateCase} disabled={isCreating}>
                {isCreating ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Create Case
              </Button>
              <Button variant="outline" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
            <p className="text-muted-foreground">Loading cases...</p>
          </div>
        ) : !casesData?.cases || casesData.cases.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No cases found for this patient.</p>
            <p className="text-sm">Click &quot;Create Case&quot; to add a new case.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {casesData.cases.map((caseItem) => (
              <div key={caseItem.caseId} className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium">{caseItem.caseName}</h4>
                    <p className="text-sm text-muted-foreground">
                      {caseItem.type} • Created {new Date(caseItem.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      caseItem.status === 'active' ? 'bg-green-100 text-green-700' : 
                      caseItem.status === 'closed' ? 'bg-gray-100 text-gray-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {caseItem.status}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedCase(caseItem as any)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}