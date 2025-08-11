"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  User, 
  Mail, 
  Phone, 
  Edit, 
  ChevronLeft,
  AlertCircle 
} from "lucide-react";
import PatientImageCell from "@/components/PatientImageCell";
import ProfileAvatar from "@/components/ui/ProfileAvatar";
import { PatientProfileProps, Patient, UserRole } from "@/types/patient.types";

// Ensure backwards compatibility while introducing types
interface PatientProfileLayoutProps extends Omit<PatientProfileProps, 'patient'> {
  patient: Patient | any; // Allow both typed and untyped for migration
}

const roleThemes = {
  clinic_admin: {
    gradient: "from-blue-600 via-indigo-600 to-purple-600",
    textColor: "text-blue-100",
    idColor: "text-blue-200",
    tabActiveColor: "border-blue-500 text-blue-600 bg-blue-50/50",
    tabIconColor: "text-blue-600",
    headerIconBg: "bg-blue-100",
    hoverColor: "hover:text-blue-600"
  },
  super_admin: {
    gradient: "from-purple-600 via-pink-600 to-red-600",
    textColor: "text-purple-100",
    idColor: "text-purple-200",
    tabActiveColor: "border-purple-500 text-purple-600 bg-purple-50/50",
    tabIconColor: "text-purple-600",
    headerIconBg: "bg-purple-100",
    hoverColor: "hover:text-purple-600"
  },
  staff: {
    gradient: "from-medical-600 via-green-600 to-teal-600",
    textColor: "text-green-100",
    idColor: "text-green-200",
    tabActiveColor: "border-medical-500 text-medical-600 bg-medical-50/50",
    tabIconColor: "text-medical-600",
    headerIconBg: "bg-medical-100",
    hoverColor: "hover:text-medical-600"
  }
};

const PatientProfileLayout: React.FC<PatientProfileLayoutProps> = ({
  patient,
  activeSection,
  setActiveSection,
  navigationItems,
  userRole,
  backPath,
  editPath,
  children,
  sectionDescriptions = {}
}) => {
  const router = useRouter();
  
  // Safety check for patient data
  if (!patient) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <User className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium text-foreground">
            Patient Not Available
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Patient data could not be loaded.
          </p>
        </div>
      </div>
    );
  }

  const theme = roleThemes[userRole] || roleThemes.staff; // Fallback to staff theme

  const calculateAge = (dateOfBirth?: string) => {
    if (!dateOfBirth) return "Unknown";
    try {
      const today = new Date();
      const birthDate = new Date(dateOfBirth);
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    } catch {
      return "Unknown";
    }
  };

  const PatientAvatar = userRole === 'staff' ? ProfileAvatar : PatientImageCell;

  return (
    <div className="h-full bg-gradient-to-br from-gray-50 to-white">
      <div className="max-w-7xl mx-auto">
        {/* Full-Width Modern Patient Header */}
        <div className="bg-white shadow-xl rounded-2xl mb-8 overflow-hidden border border-gray-100">
          <div className={`bg-gradient-to-r ${theme.gradient} px-8 py-6`}>
            <div className="flex items-center justify-between">
              {/* Patient Info Section */}
              <div className="flex items-center space-x-6">
                <div className="relative">
                  {userRole === 'staff' ? (
                    <ProfileAvatar
                      user={{
                        userId: patient.patientId,
                        firstName: patient.firstName,
                        lastName: patient.lastName,
                        profileImage: patient.profileImage
                      }}
                      size={80}
                      fallbackClassName="bg-medical-500"
                    />
                  ) : (
                    <PatientImageCell
                      patient={patient}
                      size={80}
                    />
                  )}
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 border-2 border-white rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                </div>
                <div className="text-white">
                  <h1 className="text-3xl font-bold mb-2">
                    {patient.firstName} {patient.lastName}
                  </h1>
                  <div className="flex items-center gap-4 mb-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span className={`${theme.textColor} font-medium`}>
                        {calculateAge(patient.dateOfBirth)} years old
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      <span className={`${theme.textColor} font-medium`}>{patient.email || 'No email'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      <span className={`${theme.textColor} font-medium`}>{patient.phoneNumber || 'No phone'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-sm">
                      🩸 {patient.bloodType || "Unknown"}
                    </span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-sm">
                      <div className="w-2 h-2 bg-green-300 rounded-full mr-2 animate-pulse"></div>
                      {(patient.status || "active").charAt(0).toUpperCase() + (patient.status || "active").slice(1)}
                    </span>
                    <span className={`text-xs ${theme.idColor} font-mono bg-white/10 px-2 py-1 rounded`}>
                      ID: {patient.patientId.slice(0, 8)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  onClick={() => router.push(backPath)}
                  className="h-11 px-6 bg-white/10 border-white/20 text-white hover:bg-white/20 backdrop-blur-sm transition-all duration-200"
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  {userRole === 'staff' ? 'Back to Patients' : 'Back to Patients'}
                </Button>
                {editPath && (
                  <Button
                    onClick={() => router.push(editPath)}
                    className="h-11 px-6 bg-white text-blue-600 hover:bg-gray-50 font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Patient
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Modern Tab Navigation */}
          <div className="border-b border-gray-200 bg-white">
            <div className="px-8">
              <nav className="flex space-x-8 overflow-x-auto scrollbar-hide">
                {navigationItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`whitespace-nowrap flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                      activeSection === item.id
                        ? theme.tabActiveColor
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <div className={`${activeSection === item.id ? theme.tabIconColor : "text-gray-400"}`}>
                      {item.icon}
                    </div>
                    <span className="font-semibold">{item.label}</span>
                    {/* Optional badge for notifications/counts */}
                    {item.count !== undefined && item.count > 0 && (
                      <span className={`ml-2 ${theme.headerIconBg} ${theme.tabIconColor} text-xs rounded-full px-2 py-0.5`}>
                        {item.count}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </div>

        {/* Modern Content Area */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          {/* Section Header */}
          <div className="border-b border-gray-100 px-8 py-6 bg-gradient-to-r from-gray-50 to-white">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                  <div className={`p-2 ${theme.headerIconBg} rounded-lg`}>
                    {navigationItems.find((item) => item.id === activeSection)?.icon}
                  </div>
                  {navigationItems.find((item) => item.id === activeSection)?.label}
                </h2>
                <p className="text-gray-600 mt-1">
                  {sectionDescriptions[activeSection] || 'Patient information and medical records'}
                </p>
              </div>
              
              {/* Breadcrumb */}
              <nav className="flex items-center space-x-2 text-sm text-gray-500">
                <button
                  onClick={() => router.push(backPath)}
                  className={`${theme.hoverColor} transition-colors duration-200 font-medium`}
                >
                  {userRole === 'staff' ? 'My Patients' : 'Patients'}
                </button>
                <span className="text-gray-400">/</span>
                <span className="text-gray-700 font-medium">
                  {patient.firstName} {patient.lastName}
                </span>
                <span className="text-gray-400">/</span>
                <span className={`${theme.tabIconColor} font-semibold`}>
                  {navigationItems.find((item) => item.id === activeSection)?.label}
                </span>
              </nav>
            </div>
          </div>

          {/* Dynamic Content */}
          <div className="p-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientProfileLayout;