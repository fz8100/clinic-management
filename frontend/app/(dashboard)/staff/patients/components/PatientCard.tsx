"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ProfileAvatar from "@/components/ui/ProfileAvatar";
import {
  User,
  Phone,
  Mail,
  Calendar,
  Clock,
  ChevronRight,
} from "lucide-react";
import type { PatientSearchResult } from "../../types";

interface PatientCardProps {
  patient: PatientSearchResult;
  onViewDetails: (patientId: string) => void;
  className?: string;
}

const PatientCard: React.FC<PatientCardProps> = ({
  patient,
  onViewDetails,
  className = "",
}) => {
  return (
    <div
      className={`group relative p-6 bg-gradient-to-br from-white to-gray-50/50 rounded-xl border border-gray-200 hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer ${className}`}
      onClick={() => onViewDetails(patient.patientId)}
    >
      <div className="flex items-start justify-between">
        {/* Patient Info */}
        <div className="flex items-start space-x-4 flex-1">
          <div className="relative">
            <ProfileAvatar
              user={{
                userId: patient.patientId,
                firstName: patient.name.split(' ')[0],
                lastName: patient.name.split(' ').slice(1).join(' '),
                profileImage: patient.profileImage
              }}
              size="lg"
              className="shadow-lg"
            />
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white"></div>
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-lg font-semibold text-gray-900">{patient.name}</h3>
              <Badge 
                variant="outline" 
                className={`${
                  patient.status === 'active' 
                    ? 'bg-green-50 text-green-700 border-green-200' 
                    : 'bg-gray-50 text-gray-700 border-gray-200'
                }`}
              >
                {patient.status}
              </Badge>
            </div>
            
            {/* Contact Information */}
            <div className="space-y-2 mb-4">
              {patient.email && (
                <div className="flex items-center text-sm text-gray-600">
                  <Mail className="h-4 w-4 mr-2 text-gray-400" />
                  <span className="truncate">{patient.email}</span>
                </div>
              )}
              {patient.phone && (
                <div className="flex items-center text-sm text-gray-600">
                  <Phone className="h-4 w-4 mr-2 text-gray-400" />
                  <span>{patient.phone}</span>
                </div>
              )}
            </div>

            {/* Visit Statistics */}
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center">
                <span className="font-medium text-gray-900">{patient.totalVisits}</span>
                <span className="text-gray-500 ml-1">total visits</span>
              </div>
              
              {patient.lastVisit && (
                <div className="flex items-center text-gray-500">
                  <Clock className="h-3 w-3 mr-1" />
                  <span>Last: {new Date(patient.lastVisit).toLocaleDateString()}</span>
                </div>
              )}
            </div>

            {/* Next Appointment */}
            {patient.nextAppointment && (
              <div className="mt-3 p-2 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center text-sm text-blue-700">
                  <Calendar className="h-4 w-4 mr-2" />
                  <span className="font-medium">Next visit: </span>
                  <span className="ml-1">
                    {new Date(patient.nextAppointment).toLocaleDateString()}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Button */}
        <div className="flex-shrink-0 ml-4">
          <Button
            size="sm"
            variant="ghost"
            className="opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-blue-50"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PatientCard;