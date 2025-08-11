"use client";

import React, { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import OptimizedImageDisplay from "@/components/OptimizedImageDisplay";
import {
  ModernPageHeader,
  ModernSectionCard,
  ModernLoadingState,
  ModernEmptyState,
} from "@/components/ui/modern/ModernComponents";
import { AppointmentSOAPNotes } from "@/components/appointments/AppointmentSOAPNotes";
import { TreatmentNotesForm } from "@/components/appointments/TreatmentNotesForm";
import { useGetAppointmentSOAPNotesQuery } from "@/store/api/soapNotesApi";
import { useGetAppointmentTreatmentNoteQuery } from "@/store/api/treatmentNotesApi";
import {
  Calendar,
  Clock,
  User,
  FileText,
  Phone,
  Mail,
  MapPin,
  ArrowLeft,
  Edit,
  CheckCircle,
  XCircle,
  AlertCircle,
  Stethoscope,
  Heart,
  FileCheck,
  Activity,
  Clipboard,
} from "lucide-react";
import { useGetAppointmentsQuery, useUpdateAppointmentMutation } from "@/store/api/appointmentsApi";
import { useGetPatientsQuery } from "@/store/api/patientsApi";
import { useAppSelector } from "@/hooks/redux";
import { selectCurrentUser } from "@/store/slices/authSlice";
import { useToast } from "@/hooks/useToast";
import type { AppointmentWithPatient } from "../../types";

export default function SingleAppointmentPage() {
  const router = useRouter();
  const params = useParams();
  const appointmentId = params?.appointmentId as string;
  const user = useAppSelector(selectCurrentUser);
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'details' | 'medical' | 'treatment' | 'soap'>('details');
  const [isEditingAppointment, setIsEditingAppointment] = useState(false);
  const [editingAppointmentData, setEditingAppointmentData] = useState({
    type: '',
    notes: '',
    status: ''
  });

  // Fetch appointment data
  const {
    data: appointmentsData,
    isLoading: isLoadingAppointments,
    error: appointmentsError,
  } = useGetAppointmentsQuery(
    user?.userId ? { staffId: user.userId } : undefined,
    {
      skip: !user?.userId,
    }
  );

  // Fetch patient data
  const {
    data: patientsData,
    isLoading: isLoadingPatients,
  } = useGetPatientsQuery(
    user?.clinicId ? { clinicId: user.clinicId } : undefined,
    {
      skip: !user?.clinicId,
    }
  );

  // Update appointment mutation
  const [updateAppointment, { isLoading: isUpdatingAppointment }] = useUpdateAppointmentMutation();

  // Fetch SOAP notes for this appointment
  const { data: soapNotesData } = useGetAppointmentSOAPNotesQuery(appointmentId, {
    skip: !appointmentId,
  });
  const soapNotes = soapNotesData?.soapNotes || [];

  // Fetch treatment note for this appointment
  const { data: treatmentNoteData } = useGetAppointmentTreatmentNoteQuery(appointmentId, {
    skip: !appointmentId,
  });
  const hasTreatmentNote = treatmentNoteData?.hasNote || false;

  // Find the specific appointment
  const appointment = appointmentsData?.appointments?.find(
    (apt) => apt.appointmentId === appointmentId
  ) as AppointmentWithPatient | undefined;

  // Find patient details
  const patient = patientsData?.patients?.find(
    (p) => p.patientId === appointment?.patientId
  );

  const isLoading = isLoadingAppointments || isLoadingPatients;
  const error = appointmentsError;

  if (isLoading) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6 max-w-6xl mx-auto">
        <ModernLoadingState
          title="Loading appointment details..."
          description="Please wait while we fetch the appointment information"
        />
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6 max-w-6xl mx-auto">
        <ModernPageHeader
          title="Appointment Not Found"
          description="The requested appointment could not be found"
          icon={Calendar}
          variant="danger"
        />
        <ModernEmptyState
          title="Appointment Not Found"
          description="This appointment may have been deleted or you may not have permission to view it."
          icon={Calendar}
          action={{
            label: "Back to Appointments",
            onClick: () => router.push("/staff/appointments"),
          }}
        />
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'confirmed':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'scheduled':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'cancelled':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      case 'confirmed':
        return <Calendar className="h-4 w-4" />;
      case 'scheduled':
        return <Clock className="h-4 w-4" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
      dateShort: date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
  };

  const { date, time, dateShort } = formatDateTime(appointment.appointmentDate);
  const isToday = new Date(appointment.appointmentDate).toDateString() === new Date().toDateString();
  const isPast = new Date(appointment.appointmentDate) < new Date();

  // Initialize editing data when appointment changes
  React.useEffect(() => {
    if (appointment) {
      setEditingAppointmentData({
        type: appointment.type || '',
        notes: appointment.notes || '',
        status: appointment.status || ''
      });
    }
  }, [appointment]);

  const handleStartEditAppointment = () => {
    setIsEditingAppointment(true);
  };

  const handleCancelEditAppointment = () => {
    setIsEditingAppointment(false);
    if (appointment) {
      setEditingAppointmentData({
        type: appointment.type || '',
        notes: appointment.notes || '',
        status: appointment.status || ''
      });
    }
  };

  const handleSaveAppointment = async () => {
    if (!appointment) return;

    try {
      await updateAppointment({
        appointmentId: appointment.appointmentId,
        data: {
          type: editingAppointmentData.type as 'consultation' | 'procedure' | 'follow-up' | 'checkup',
          notes: editingAppointmentData.notes,
          status: editingAppointmentData.status as 'scheduled' | 'completed' | 'cancelled' | 'confirmed' | 'in-progress' | 'no-show'
        }
      }).unwrap();

      toast.success("Success", "Appointment updated successfully");
      
      setIsEditingAppointment(false);
    } catch (error: any) {
      toast.error("Error", error.data?.message || "Failed to update appointment");
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Header with Back Button */}
      <div className="flex items-center space-x-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push("/staff/appointments")}
          className="flex items-center space-x-2"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Appointments</span>
        </Button>
      </div>

      {/* Page Header */}
      <div className="space-y-4">
        <ModernPageHeader
          title="Appointment Details"
          description={`${appointment.patientName || `Patient ${appointment.patientId.slice(-8)}`} • ${dateShort} at ${time}`}
          icon={Stethoscope}
          variant="primary"
        />
        <div className="flex justify-start">
          <Badge className={`${getStatusColor(appointment.status)} flex items-center space-x-1`}>
            {getStatusIcon(appointment.status)}
            <span>{appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1).replace('-', ' ')}</span>
          </Badge>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 p-1 bg-gray-100 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('details')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'details'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>Details</span>
        </button>
        <button
          onClick={() => setActiveTab('medical')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'medical'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Heart className="h-4 w-4" />
          <span>Medical Info</span>
        </button>
        <button
          onClick={() => setActiveTab('treatment')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'treatment'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <FileCheck className="h-4 w-4" />
          <span>Treatment Notes</span>
          {hasTreatmentNote && (
            <Badge variant="secondary" className="ml-2 bg-green-100 text-green-700 text-xs">
              ✓
            </Badge>
          )}
        </button>
        <button
          onClick={() => setActiveTab('soap')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'soap'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Clipboard className="h-4 w-4" />
          <span>SOAP Notes</span>
          {soapNotes.length > 0 && (
            <Badge variant="secondary" className="ml-2 bg-blue-100 text-blue-700 text-xs">
              {soapNotes.length}
            </Badge>
          )}
        </button>
      </div>

      {/* Content based on active tab */}
      {activeTab === 'details' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Appointment Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Schedule Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center space-x-2">
                  <Clock className="h-5 w-5 text-blue-600" />
                  <span>Schedule Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Date</label>
                    <p className="text-lg font-semibold text-gray-900">{date}</p>
                    {isToday && (
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700 mt-1">
                        Today
                      </Badge>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Time</label>
                    <p className="text-lg font-semibold text-gray-900">{time}</p>
                    <p className="text-sm text-gray-600">{appointment.duration} minutes</p>
                  </div>
                </div>
                
                <Separator />
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Appointment Type</label>
                    {isEditingAppointment ? (
                      <Select
                        value={editingAppointmentData.type}
                        onValueChange={(value) => setEditingAppointmentData(prev => ({...prev, type: value}))}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="consultation">Consultation</SelectItem>
                          <SelectItem value="follow-up">Follow-up</SelectItem>
                          <SelectItem value="checkup">Checkup</SelectItem>
                          <SelectItem value="procedure">Procedure</SelectItem>
                          <SelectItem value="surgery">Surgery</SelectItem>
                          <SelectItem value="therapy">Therapy</SelectItem>
                          <SelectItem value="emergency">Emergency</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="flex items-center space-x-2 mt-1">
                        <Stethoscope className="h-4 w-4 text-gray-600" />
                        <p className="font-medium text-gray-900 capitalize">{appointment.type}</p>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Status</label>
                    {isEditingAppointment ? (
                      <Select
                        value={editingAppointmentData.status}
                        onValueChange={(value) => setEditingAppointmentData(prev => ({...prev, status: value}))}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="scheduled">Scheduled</SelectItem>
                          <SelectItem value="confirmed">Confirmed</SelectItem>
                          <SelectItem value="in-progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                          <SelectItem value="no-show">No Show</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="mt-1">
                        <Badge className={`${getStatusColor(appointment.status)} flex items-center space-x-1 w-fit`}>
                          {getStatusIcon(appointment.status)}
                          <span>{appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1).replace('-', ' ')}</span>
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Appointment Notes</label>
                  {isEditingAppointment ? (
                    <Textarea
                      value={editingAppointmentData.notes}
                      onChange={(e) => setEditingAppointmentData(prev => ({...prev, notes: e.target.value}))}
                      placeholder="Add appointment notes..."
                      className="mt-1"
                      rows={3}
                    />
                  ) : (
                    <p className="text-gray-900 mt-1 leading-relaxed">
                      {appointment.notes || <span className="text-gray-500 italic">No notes added</span>}
                    </p>
                  )}
                </div>

                {isEditingAppointment && (
                  <div className="flex justify-end space-x-2 pt-2 border-t">
                    <Button
                      variant="outline"
                      onClick={handleCancelEditAppointment}
                      disabled={isUpdatingAppointment}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSaveAppointment}
                      disabled={isUpdatingAppointment}
                    >
                      {isUpdatingAppointment ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Patient Information Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center space-x-2">
                  <User className="h-5 w-5 text-purple-600" />
                  <span>Patient Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start space-x-4">
                  <div className="relative">
                    <OptimizedImageDisplay
                      imageUrl={
                        typeof patient?.profileImage === 'string' 
                          ? patient.profileImage 
                          : patient?.profileImage?.imageUrl || ""
                      }
                      alt={appointment.patientName || 'Patient'}
                      fallbackInitials={appointment.patientName ? appointment.patientName.charAt(0) : 'P'}
                      size={64}
                      className="w-16 h-16 rounded-full"
                      suppressErrors={true}
                    />
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-full border-2 border-gray-200 flex items-center justify-center">
                      <div className={`w-3 h-3 rounded-full ${
                        appointment.status === 'completed' ? 'bg-green-500' :
                        appointment.status === 'confirmed' ? 'bg-blue-500' :
                        appointment.status === 'cancelled' ? 'bg-red-500' :
                        'bg-yellow-500'
                      }`} />
                    </div>
                  </div>
                  
                  <div className="flex-1 space-y-3">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">
                        {appointment.patientName || `Patient ${appointment.patientId.slice(-8)}`}
                      </h3>
                      <p className="text-sm text-gray-600">Patient ID: {appointment.patientId.slice(-8)}</p>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(appointment.patientEmail || patient?.email) && (
                        <div className="flex items-center space-x-2 text-gray-600">
                          <Mail className="h-4 w-4" />
                          <span className="text-sm">{appointment.patientEmail || patient?.email}</span>
                        </div>
                      )}
                      {(appointment.patientPhone || patient?.phoneNumber) && (
                        <div className="flex items-center space-x-2 text-gray-600">
                          <Phone className="h-4 w-4" />
                          <span className="text-sm">{appointment.patientPhone || patient?.phoneNumber}</span>
                        </div>
                      )}
                      {patient?.address && (
                        <div className="flex items-center space-x-2 text-gray-600 sm:col-span-2">
                          <MapPin className="h-4 w-4" />
                          <span className="text-sm">{patient.address}</span>
                        </div>
                      )}
                    </div>

                    {patient && (
                      <div className="pt-2 border-t border-gray-100">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">Age:</span>
                            <span className="ml-2 font-medium">
                              {patient.dateOfBirth ? 
                                Math.floor((new Date().getTime() - new Date(patient.dateOfBirth).getTime()) / (1000 * 60 * 60 * 24 * 365))
                                : 'N/A'
                              } years
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">Gender:</span>
                            <span className="ml-2 font-medium capitalize">{patient.gender || 'N/A'}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Side Panel */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full justify-start" 
                  variant="outline"
                  onClick={() => setActiveTab('treatment')}
                >
                  <FileCheck className="h-4 w-4 mr-2" />
                  {hasTreatmentNote ? 'View Treatment Notes' : 'Add Treatment Notes'}
                </Button>
                {appointment.status !== 'completed' && appointment.status !== 'cancelled' && (
                  <Button 
                    className="w-full justify-start" 
                    variant="outline"
                    onClick={handleStartEditAppointment}
                    disabled={isEditingAppointment}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Appointment
                  </Button>
                )}
                <Button 
                  className="w-full justify-start" 
                  variant="outline"
                  onClick={() => {
                    // TODO: Implement follow-up scheduling
                    toast.info("Coming Soon", "Follow-up scheduling will be available in the next update.");
                  }}
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  Schedule Follow-up
                </Button>
              </CardContent>
            </Card>

            {/* Appointment Timeline */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Timeline</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Appointment Created</p>
                      <p className="text-xs text-gray-500">
                        {new Date(appointment.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                  
                  {appointment.status === 'completed' && appointment.completedAt && (
                    <div className="flex items-start space-x-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Appointment Completed</p>
                        <p className="text-xs text-gray-500">
                          {new Date(appointment.completedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'medical' && (
        <div className="space-y-6">
          {/* Medical Summary */}
          {appointment.status === 'completed' && (appointment.diagnosis || appointment.medications) ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center space-x-2">
                  <Activity className="h-5 w-5 text-green-600" />
                  <span>Medical Summary</span>
                </CardTitle>
                <CardDescription>
                  Medical information from this appointment
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {appointment.diagnosis && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Diagnosis</label>
                    <p className="mt-1 text-gray-900 leading-relaxed">{appointment.diagnosis}</p>
                  </div>
                )}
                
                {appointment.medications && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Medications Prescribed</label>
                    <p className="mt-1 text-gray-900 leading-relaxed">{appointment.medications}</p>
                  </div>
                )}
                
                {appointment.followUpRequired && (
                  <div className="flex items-center space-x-2 mt-4">
                    <AlertCircle className="h-4 w-4 text-amber-500" />
                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                      Follow-up Required
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <ModernEmptyState
              title="No Medical Information"
              description={
                appointment.status === 'completed'
                  ? "No medical summary was recorded for this appointment."
                  : "Medical information will be available after the appointment is completed."
              }
              icon={Heart}
              action={
                appointment.status !== 'completed' && appointment.status !== 'cancelled'
                  ? {
                      label: "Add Treatment Notes",
                      onClick: () => setActiveTab('treatment'),
                    }
                  : undefined
              }
            />
          )}
        </div>
      )}

      {activeTab === 'treatment' && (
        <div className="space-y-6">
          <ModernSectionCard
            title="Treatment Notes"
            description="Simple clinical notes for this appointment - visible to patient in their dashboard"
            icon={FileCheck}
            variant="primary"
          >
            <TreatmentNotesForm
              appointmentId={appointment.appointmentId}
              patientId={appointment.patientId}
              canEdit={appointment.status !== 'cancelled'}
            />
          </ModernSectionCard>
        </div>
      )}

      {activeTab === 'soap' && (
        <div className="space-y-6">
          <ModernSectionCard
            title="SOAP Notes"
            description="Professional medical documentation using SOAP note templates - confidential, only visible to medical professionals"
            icon={Clipboard}
            variant="secondary"
          >
            <div className="space-y-4">
              {soapNotes.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-center space-x-2 text-blue-700">
                    <FileCheck className="h-4 w-4" />
                    <span className="text-sm font-medium">
                      {soapNotes.length} SOAP note{soapNotes.length !== 1 ? 's' : ''} recorded for this appointment
                    </span>
                  </div>
                  <p className="text-xs text-blue-600 mt-1">
                    These professional medical notes are confidential and only visible to authorized medical staff.
                  </p>
                </div>
              )}
              
              <AppointmentSOAPNotes
                appointmentId={appointment.appointmentId}
                patientId={appointment.patientId}
                isCompleted={appointment.status === 'completed'}
                canEdit={appointment.status !== 'cancelled'}
              />
            </div>
          </ModernSectionCard>
        </div>
      )}
    </div>
  );
}