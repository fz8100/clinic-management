"use client";

import React, { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { useTranslation } from "@/hooks/useTranslation";
import { selectCurrentUser, selectUserRole } from "@/store/slices/authSlice";
import { useForm } from "react-hook-form";
import { useUpdateUserProfileMutation } from "@/store/api/usersApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import OptimizedImageUpload from "@/components/OptimizedImageUpload";
import {
  ModernPageHeader,
  ModernSectionCard,
  ModernFormSection,
  ModernLoadingState,
} from "@/components/ui/modern/ModernComponents";
import {
  User,
  Mail,
  Phone,
  Building,
  Calendar,
  Shield,
  Edit3,
  Save,
  X,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle,
  AlertTriangle,
  UserCircle,
} from "lucide-react";
import type { ProfileFormData } from "../staff/types";

// Lazy-loaded components
const PasswordStrengthIndicator = React.lazy(() => import("./components/PasswordStrengthIndicator"));
const ProfileActivityLog = React.lazy(() => import("./components/ProfileActivityLog"));

export default function ProfilePage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = useAppSelector(selectCurrentUser);
  const userRole = useAppSelector(selectUserRole);
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState<string>(user?.profileImage?.imageUrl || '');

  const [updateUserProfile, { isLoading: isUpdating }] = useUpdateUserProfileMutation();

  // Sync currentImageUrl with auth user state changes
  React.useEffect(() => {
    if (user?.profileImage?.hasImage && user?.profileImage?.imageUrl) {
      setCurrentImageUrl(user.profileImage.imageUrl);
    } else {
      setCurrentImageUrl('');
    }
  }, [user?.profileImage?.imageUrl, user?.profileImage?.hasImage]);


  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<ProfileFormData>({
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
      phoneNumber: user?.phoneNumber || "",
      specialization: user?.specialization || "",
    },
  });

  const newPassword = watch("newPassword");

  if (!user) {
    return (
      <div className="flex-1 space-y-6 p-4 sm:p-6">
        <ModernPageHeader
          title="User Profile"
          description="User not found"
          icon={User}
          variant="danger"
        />
        <ModernSectionCard
          title="Authentication Required"
          description="Please log in to access your profile"
          icon={Shield}
          variant="warning"
        >
          <div className="text-center py-8">
            <AlertTriangle className="mx-auto h-12 w-12 text-amber-500 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              User not found
            </h3>
            <p className="text-muted-foreground mb-4">
              Please log in again to access your profile.
            </p>
            <Button onClick={() => router.push("/auth/login")}>
              Return to Login
            </Button>
          </div>
        </ModernSectionCard>
      </div>
    );
  }

  const onSubmit = async (data: ProfileFormData) => {
    try {
      setUpdateError(null);
      setUpdateSuccess(false);

      const updateData: any = {
        firstName: data.firstName,
        lastName: data.lastName,
        phoneNumber: data.phoneNumber,
      };

      // Include specialization for staff/doctors
      if (userRole === "staff" && data.specialization) {
        updateData.specialization = data.specialization;
      }

      // Include password change if provided
      if (isChangingPassword && data.currentPassword && data.newPassword) {
        updateData.currentPassword = data.currentPassword;
        updateData.newPassword = data.newPassword;
      }

      await updateUserProfile(updateData).unwrap();

      setUpdateSuccess(true);
      setIsEditing(false);
      setIsChangingPassword(false);
      
      // Reset password fields
      reset({
        ...data,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error: any) {
      console.error("Profile update error:", error);
      setUpdateError(
        error.data?.error || "Failed to update profile. Please try again."
      );
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setIsChangingPassword(false);
    setUpdateError(null);
    setUpdateSuccess(false);
    reset({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phoneNumber: user.phoneNumber || "",
      specialization: user.specialization || "",
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  };

  const handleImageUploaded = (imageUrl: string) => {
    if (imageUrl) {
      setCurrentImageUrl(imageUrl);
      setUpdateSuccess(true);
      setUpdateError(null);
    } else {
      setCurrentImageUrl('');
      setUpdateError('Image upload failed. Please try again.');
      setUpdateSuccess(false);
    }
  };

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case "super_admin":
        return "Super Administrator";
      case "clinic_admin":
        return "Clinic Administrator";
      case "staff":
        return "Medical Staff";
      case "patient":
        return t('COMMON.PATIENT');
      default:
        return role;
    }
  };

  const getPasswordStrength = (password: string) => {
    const requirements = {
      length: password ? password.length >= 8 : false,
      lowercase: password ? /[a-z]/.test(password) : false,
      uppercase: password ? /[A-Z]/.test(password) : false,
      number: password ? /\d/.test(password) : false,
      special: password ? /[@$!%*?&]/.test(password) : false,
    };

    if (!password) return { 
      score: 0, 
      text: "Very Weak", 
      color: "text-red-500",
      requirements
    };
    
    let score = 0;
    Object.values(requirements).forEach(req => req && score++);

    const colors = ["text-red-500", "text-red-500", "text-orange-500", "text-yellow-500", "text-green-500"];
    const texts = ["Very Weak", "Weak", "Fair", "Good", "Strong"];

    return {
      score,
      text: texts[score - 1] || "Very Weak",
      color: colors[score - 1] || "text-red-500",
      requirements,
    };
  };

  const passwordStrength = getPasswordStrength(newPassword || "");

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Modern Header */}
      <ModernPageHeader
        title="User Profile"
        description="Manage your account information and preferences"
        icon={UserCircle}
        variant="primary"
        stats={[
          { label: "Role", value: getRoleDisplayName(userRole || "") },
          { label: "Member Since", value: new Date(user.createdAt).getFullYear().toString() },
        ]}
      />

      {/* Success Alert */}
      {updateSuccess && (
        <Alert className="mb-6 border-green-300 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Profile updated successfully!
          </AlertDescription>
        </Alert>
      )}

      {/* Error Alert */}
      {updateError && (
        <Alert className="mb-6 border-red-300 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {updateError}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile Picture & Basic Info - Mobile First */}
        <ModernSectionCard
          title="Profile Overview"
          description="Your account overview and profile picture"
          icon={User}
          variant="secondary"
          className="lg:col-span-1"
        >
          <div className="text-center space-y-4">
            {/* Profile Image Upload */}
            <div className="flex justify-center mb-6">
              <Suspense fallback={<div className="w-32 h-32 bg-gray-200 rounded-full animate-pulse" />}>
                <div className="flex flex-col items-center">
                  <OptimizedImageUpload
                    userId={user.userId}
                    currentImageUrl={currentImageUrl}
                    onImageUploaded={handleImageUploaded}
                    maxSizeMB={5}
                    className="flex flex-col items-center"
                  />
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    Upload a profile picture (max 5MB)
                  </p>
                </div>
              </Suspense>
            </div>

            {/* User Info */}
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">
                {user.firstName} {user.lastName}
              </h3>
              <div className="flex items-center justify-center gap-2 mb-4">
                <Shield className="h-4 w-4 text-purple-500" />
                <span className="text-purple-700 font-medium">
                  {getRoleDisplayName(userRole || "")}
                </span>
              </div>
            </div>

            {/* Account Details */}
            <div className="space-y-3 text-left bg-gray-50 p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm font-medium text-gray-900 truncate">{user.email}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">Member Since</p>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Shield className="h-4 w-4 text-green-500" />
                <div>
                  <p className="text-xs text-gray-500">Status</p>
                  <p className="text-sm font-medium text-green-600">Active</p>
                </div>
              </div>
            </div>
          </div>
        </ModernSectionCard>

        {/* Profile Form - Mobile Responsive */}
        <ModernSectionCard
          title="Profile Information" 
          description={isEditing ? "Update your personal information" : "Your current profile information"}
          icon={Edit3}
          variant="primary"
          className="lg:col-span-2"
          headerActions={
            !isEditing ? (
              <Button
                onClick={() => setIsEditing(true)}
                size="sm"
                className="bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
              >
                <Edit3 className="h-4 w-4 mr-2" />
                Edit Profile
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCancelEdit}
                  disabled={isUpdating}
                >
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  form="profile-form"
                  disabled={isUpdating}
                  className="bg-gradient-to-br from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                >
                  {isUpdating ? (
                    <ModernLoadingState title="Saving..." />
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-1" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            )
          }
        >
          <form id="profile-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Personal Information */}
            <ModernFormSection
              title="Personal Information"
              description="Your basic profile details"
              icon={User}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="firstName" className="text-sm font-medium flex items-center">
                    <User className="w-4 h-4 mr-2" />
                    First Name *
                  </label>
                  {isEditing ? (
                    <Input
                      id="firstName"
                      {...register("firstName", {
                        required: "First name is required",
                        minLength: {
                          value: 2,
                          message: "First name must be at least 2 characters"
                        }
                      })}
                      className={errors.firstName ? "border-red-300" : ""}
                    />
                  ) : (
                    <p className="p-3 bg-gray-50 rounded-lg font-medium">{user.firstName}</p>
                  )}
                  {errors.firstName && (
                    <p className="text-xs text-red-600">{errors.firstName.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="lastName" className="text-sm font-medium flex items-center">
                    <User className="w-4 h-4 mr-2" />
                    Last Name *
                  </label>
                  {isEditing ? (
                    <Input
                      id="lastName"
                      {...register("lastName", {
                        required: "Last name is required",
                        minLength: {
                          value: 2,
                          message: "Last name must be at least 2 characters"
                        }
                      })}
                      className={errors.lastName ? "border-red-300" : ""}
                    />
                  ) : (
                    <p className="p-3 bg-gray-50 rounded-lg font-medium">{user.lastName}</p>
                  )}
                  {errors.lastName && (
                    <p className="text-xs text-red-600">{errors.lastName.message}</p>
                  )}
                </div>
              </div>

              {/* Email (read-only) */}
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium flex items-center">
                  <Mail className="w-4 h-4 mr-2" />
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  value={user.email}
                  disabled
                  className="bg-gray-100 cursor-not-allowed"
                />
                <p className="text-xs text-gray-500">
                  Email cannot be changed. Contact your administrator if needed.
                </p>
              </div>

              {/* Phone Number */}
              <div className="space-y-2">
                <label htmlFor="phoneNumber" className="text-sm font-medium flex items-center">
                  <Phone className="w-4 h-4 mr-2" />
                  Phone Number
                </label>
                {isEditing ? (
                  <Input
                    id="phoneNumber"
                    type="tel"
                    placeholder="+1 (555) 123-4567"
                    {...register("phoneNumber", {
                      pattern: {
                        value: /^[\+]?[1-9][\d]{0,15}$/,
                        message: "Please enter a valid phone number"
                      }
                    })}
                    className={errors.phoneNumber ? "border-red-300" : ""}
                  />
                ) : (
                  <p className="p-3 bg-gray-50 rounded-lg font-medium">
                    {user.phoneNumber || "Not provided"}
                  </p>
                )}
                {errors.phoneNumber && (
                  <p className="text-xs text-red-600">{errors.phoneNumber.message}</p>
                )}
              </div>

              {/* Specialization for staff */}
              {userRole === "staff" && (
                <div className="space-y-2">
                  <label htmlFor="specialization" className="text-sm font-medium flex items-center">
                    <Building className="w-4 h-4 mr-2" />
                    Specialization
                  </label>
                  {isEditing ? (
                    <Input
                      id="specialization"
                      placeholder="e.g., General Medicine, Cardiology, Pediatrics"
                      {...register("specialization")}
                    />
                  ) : (
                    <p className="p-3 bg-gray-50 rounded-lg font-medium">
                      {user.specialization || "Not specified"}
                    </p>
                  )}
                </div>
              )}
            </ModernFormSection>

            {/* Password Change Section */}
            {isEditing && (
              <ModernFormSection
                title="Security Settings"
                description="Update your password and security preferences"
                icon={Shield}
              >
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium">Change Password</h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsChangingPassword(!isChangingPassword)}
                  >
                    {isChangingPassword ? t('COMMON.CANCEL') : t('COMMON.CHANGE_PASSWORD')}
                  </Button>
                </div>

                {isChangingPassword && (
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                    <div className="space-y-2">
                      <label htmlFor="currentPassword" className="text-sm font-medium">
                        Current Password *
                      </label>
                      <div className="relative">
                        <Input
                          id="currentPassword"
                          type={showCurrentPassword ? "text" : "password"}
                          {...register("currentPassword", {
                            required: isChangingPassword ? "Current password is required" : false
                          })}
                          className={errors.currentPassword ? "border-red-300" : ""}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        >
                          {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      {errors.currentPassword && (
                        <p className="text-xs text-red-600">{errors.currentPassword.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="newPassword" className="text-sm font-medium">
                        New Password *
                      </label>
                      <div className="relative">
                        <Input
                          id="newPassword"
                          type={showNewPassword ? "text" : "password"}
                          {...register("newPassword", {
                            required: isChangingPassword ? "New password is required" : false,
                            minLength: {
                              value: 8,
                              message: "Password must be at least 8 characters"
                            },
                            pattern: {
                              value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
                              message: "Password must contain uppercase, lowercase, number, and special character"
                            }
                          })}
                          className={errors.newPassword ? "border-red-300" : ""}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                        >
                          {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      {errors.newPassword && (
                        <p className="text-xs text-red-600">{errors.newPassword.message}</p>
                      )}
                      
                      {/* Password Strength Indicator */}
                      {newPassword && (
                        <Suspense fallback={<div className="h-2 bg-gray-200 rounded animate-pulse" />}>
                          <PasswordStrengthIndicator 
                            password={newPassword}
                            strength={passwordStrength}
                          />
                        </Suspense>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="confirmPassword" className="text-sm font-medium">
                        Confirm New Password *
                      </label>
                      <div className="relative">
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          {...register("confirmPassword", {
                            required: isChangingPassword ? "Please confirm your password" : false,
                            validate: (value) =>
                              !isChangingPassword || value === newPassword || "Passwords do not match"
                          })}
                          className={errors.confirmPassword ? "border-red-300" : ""}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      {errors.confirmPassword && (
                        <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>
                      )}
                    </div>
                  </div>
                )}
              </ModernFormSection>
            )}
          </form>
        </ModernSectionCard>
      </div>

      {/* Activity Log - Future Enhancement */}
      <ModernSectionCard
        title="Recent Activity"
        description="Your recent account activity and login history"
        icon={Calendar}
        variant="info"
      >
        <Suspense fallback={<ModernLoadingState title="Loading activity..." />}>
          <ProfileActivityLog userId={user.userId} />
        </Suspense>
      </ModernSectionCard>
    </div>
  );
}