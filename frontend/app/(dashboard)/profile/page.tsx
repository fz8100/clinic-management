"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/redux";
import { selectCurrentUser, selectUserRole } from "@/store/slices/authSlice";
import { useForm } from "react-hook-form";
import { useUpdateUserProfileMutation } from "@/store/api/usersApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import ImageUpload from "@/components/ImageUpload";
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
} from "lucide-react";

interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  specialization?: string;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);
  const userRole = useAppSelector(selectUserRole);
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState<string>('');

  const [updateUserProfile, { isLoading: isUpdating }] = useUpdateUserProfileMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<ProfileForm>({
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
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <h3 className="mt-2 text-sm font-medium text-foreground">
            User not found
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Please log in again.
          </p>
        </div>
      </div>
    );
  }

  const onSubmit = async (data: ProfileForm) => {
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
    setCurrentImageUrl(imageUrl);
    setUpdateSuccess(true);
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
        return "Patient";
      default:
        return role;
    }
  };

  const getPasswordStrength = (password: string) => {
    if (!password) return { score: 0, text: "", color: "" };
    
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[a-z]/.test(password)) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[@$!%*?&]/.test(password)) score += 1;

    const colors = ["text-red-500", "text-red-500", "text-orange-500", "text-yellow-500", "text-green-500"];
    const texts = ["Very Weak", "Weak", "Fair", "Good", "Strong"];

    return {
      score,
      text: texts[score - 1] || "Very Weak",
      color: colors[score - 1] || "text-red-500"
    };
  };

  const passwordStrength = getPasswordStrength(newPassword || "");

  return (
    <div className="container mx-auto py-6 px-4 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">User Profile</h1>
            <p className="text-muted-foreground">
              Manage your account information and preferences
            </p>
          </div>
        </div>

        {!isEditing && (
          <Button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2"
          >
            <Edit3 className="h-4 w-4" />
            Edit Profile
          </Button>
        )}
      </div>

      {/* Success Alert */}
      {updateSuccess && (
        <Alert className="mb-6 border-green-300 bg-green-50">
          <Shield className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Profile updated successfully!
          </AlertDescription>
        </Alert>
      )}

      {/* Error Alert */}
      {updateError && (
        <Alert className="mb-6 border-red-300 bg-red-50">
          <AlertDescription className="text-red-800">
            {updateError}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {/* Profile Picture & Basic Info */}
        <Card className="md:col-span-1">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <ImageUpload
                userId={user.userId}
                currentImageUrl={currentImageUrl}
                onImageUploaded={handleImageUploaded}
                maxSizeMB={5}
                label=""
                className="flex flex-col items-center"
              />
            </div>
            <CardTitle>{user.firstName} {user.lastName}</CardTitle>
            <CardDescription className="flex items-center justify-center gap-2">
              <Shield className="h-4 w-4" />
              {getRoleDisplayName(userRole || "")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Email:</span>
              </div>
              <p className="text-foreground ml-6">{user.email}</p>
              
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Member since:</span>
              </div>
              <p className="text-foreground ml-6">
                {new Date(user.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>

              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Status:</span>
              </div>
              <p className="text-green-600 ml-6 font-medium">Active</p>
            </div>
          </CardContent>
        </Card>

        {/* Profile Form */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Profile Information
              {isEditing && (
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
                    loading={isUpdating}
                    disabled={isUpdating}
                  >
                    <Save className="h-4 w-4 mr-1" />
                    Save Changes
                  </Button>
                </div>
              )}
            </CardTitle>
            <CardDescription>
              {isEditing 
                ? "Update your personal information below" 
                : "Your current profile information"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form id="profile-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="firstName" className="text-sm font-medium flex items-center">
                    <User className="w-4 h-4 mr-1" />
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
                      error={errors.firstName?.message}
                    />
                  ) : (
                    <p className="p-2 bg-muted/50 rounded-md">{user.firstName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="lastName" className="text-sm font-medium flex items-center">
                    <User className="w-4 h-4 mr-1" />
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
                      error={errors.lastName?.message}
                    />
                  ) : (
                    <p className="p-2 bg-muted/50 rounded-md">{user.lastName}</p>
                  )}
                </div>
              </div>

              {/* Email (read-only) */}
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium flex items-center">
                  <Mail className="w-4 h-4 mr-1" />
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  value={user.email}
                  disabled
                  className="bg-muted/50"
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed. Contact your administrator if needed.
                </p>
              </div>

              {/* Phone Number */}
              <div className="space-y-2">
                <label htmlFor="phoneNumber" className="text-sm font-medium flex items-center">
                  <Phone className="w-4 h-4 mr-1" />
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
                    error={errors.phoneNumber?.message}
                  />
                ) : (
                  <p className="p-2 bg-muted/50 rounded-md">
                    {user.phoneNumber || "Not provided"}
                  </p>
                )}
              </div>

              {/* Specialization for staff */}
              {userRole === "staff" && (
                <div className="space-y-2">
                  <label htmlFor="specialization" className="text-sm font-medium flex items-center">
                    <Building className="w-4 h-4 mr-1" />
                    Specialization
                  </label>
                  {isEditing ? (
                    <Input
                      id="specialization"
                      placeholder="e.g., General Medicine, Cardiology, Pediatrics"
                      {...register("specialization")}
                    />
                  ) : (
                    <p className="p-2 bg-muted/50 rounded-md">
                      {user.specialization || "Not specified"}
                    </p>
                  )}
                </div>
              )}

              {/* Password Change Section */}
              {isEditing && (
                <div className="pt-6 border-t">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium">Change Password</h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsChangingPassword(!isChangingPassword)}
                    >
                      {isChangingPassword ? "Cancel" : "Change Password"}
                    </Button>
                  </div>

                  {isChangingPassword && (
                    <div className="space-y-4">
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
                            error={errors.currentPassword?.message}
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
                            error={errors.newPassword?.message}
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
                        {newPassword && (
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <div className="flex-1 bg-gray-200 rounded-full h-2">
                                <div 
                                  className={`h-2 rounded-full transition-all duration-300 ${
                                    passwordStrength.score <= 2 ? 'bg-red-500' :
                                    passwordStrength.score === 3 ? 'bg-yellow-500' :
                                    passwordStrength.score === 4 ? 'bg-orange-500' : 'bg-green-500'
                                  }`}
                                  style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                                />
                              </div>
                              <span className={`text-xs font-medium ${passwordStrength.color}`}>
                                {passwordStrength.text}
                              </span>
                            </div>
                          </div>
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
                            error={errors.confirmPassword?.message}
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
                      </div>
                    </div>
                  )}
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}