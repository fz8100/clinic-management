"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { useResetPasswordMutation, useVerifyResetTokenQuery } from "@/store/api/authApi";
import { useTranslation } from "@/hooks/useTranslation";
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
import { Stethoscope, ArrowLeft, Lock, Eye, EyeOff, CheckCircle, AlertCircle, Timer } from "lucide-react";

interface ResetPasswordForm {
  newPassword: string;
  confirmPassword: string;
}

function ResetPasswordContent() {
  const router = useRouter();
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isResetSuccessful, setIsResetSuccessful] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const {
    data: tokenData,
    error: tokenError,
    isLoading: isVerifyingToken,
  } = useVerifyResetTokenQuery(token || "", {
    skip: !token,
  });

  const [resetPassword, { isLoading: isResetting }] = useResetPasswordMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<ResetPasswordForm>();

  const newPassword = watch("newPassword");

  useEffect(() => {
    if (!token) {
      router.push("/auth/forgot-password");
    }
  }, [token, router]);

  const onSubmit = async (data: ResetPasswordForm) => {
    if (!token) return;

    try {
      setResetError(null);
      
      await resetPassword({
        token,
        newPassword: data.newPassword,
      }).unwrap();
      
      setIsResetSuccessful(true);
      
    } catch (error: any) {
      console.error('Reset password error:', error);
      setResetError(
        error.data?.error || t('ERRORS.FAILED_TO')
      );
    }
  };

  const getPasswordStrength = (password: string) => {
    if (!password) return { score: 0, text: "", color: "" };
    
    let score = 0;
    let feedback = [];

    if (password.length >= 8) score += 1;
    else feedback.push("at least 8 characters");

    if (/[a-z]/.test(password)) score += 1;
    else feedback.push("a lowercase letter");

    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push("an uppercase letter");

    if (/\d/.test(password)) score += 1;
    else feedback.push("a number");

    if (/[@$!%*?&]/.test(password)) score += 1;
    else feedback.push("a special character (@$!%*?&)");

    const colors = ["text-red-500", "text-red-500", "text-orange-500", "text-yellow-500", "text-green-500"];
    const texts = [t('AUTH.PASSWORD_VERY_WEAK'), t('AUTH.PASSWORD_WEAK'), t('AUTH.PASSWORD_FAIR'), t('AUTH.PASSWORD_GOOD'), t('AUTH.PASSWORD_STRONG')];

    return {
      score,
      text: texts[score - 1] || t('AUTH.PASSWORD_VERY_WEAK'),
      color: colors[score - 1] || "text-red-500",
      feedback: feedback.length > 0 ? `${t('AUTH.PASSWORD_MISSING')}${feedback.join(", ")}` : t('AUTH.GREAT_PASSWORD')
    };
  };

  const passwordStrength = getPasswordStrength(newPassword || "");

  // Loading state while verifying token
  if (isVerifyingToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-50 to-cyan-100 px-4">
        <div className="w-full max-w-md">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500 mx-auto" />
                <p className="text-muted-foreground">{t('AUTH.VERIFYING_RESET_TOKEN')}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Invalid token state
  if (tokenError || !tokenData?.valid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-50 to-cyan-100 px-4">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-cyan-500 rounded-2xl mb-4">
              <Stethoscope className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">ClinicCare</h1>
            <p className="text-muted-foreground">Management System</p>
          </div>

          <Card className="border-red-200 bg-red-50">
            <CardHeader className="text-center pb-4">
              <div className="flex justify-center mb-4">
                <div className="flex items-center justify-center w-16 h-16 bg-red-100 rounded-full">
                  <AlertCircle className="w-8 h-8 text-red-600" />
                </div>
              </div>
              <CardTitle className="text-red-800">{t('AUTH.INVALID_RESET_LINK')}</CardTitle>
              <CardDescription className="text-red-700">
                This password reset link is invalid or has expired
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert className="border-red-300 bg-red-50 mb-4">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  {tokenData?.error || "The reset link you clicked is invalid or has expired. Please request a new password reset."}
                </AlertDescription>
              </Alert>

              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => router.push("/auth/login")}
                  className="flex-1"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  {t('AUTH.BACK_TO_LOGIN')}
                </Button>
                <Button
                  onClick={() => router.push("/auth/forgot-password")}
                  className="flex-1"
                >
                  Request New Reset
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Success state
  if (isResetSuccessful) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-50 to-cyan-100 px-4">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-cyan-500 rounded-2xl mb-4">
              <Stethoscope className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">ClinicCare</h1>
            <p className="text-muted-foreground">Management System</p>
          </div>

          <Card className="border-green-200 bg-green-50">
            <CardHeader className="text-center pb-4">
              <div className="flex justify-center mb-4">
                <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <CardTitle className="text-green-800">{t('AUTH.PASSWORD_RESET_SUCCESS')}</CardTitle>
              <CardDescription className="text-green-700">
                {t('AUTH.PASSWORD_UPDATED_MESSAGE')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert className="border-green-300 bg-green-50 mb-4">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  Your password has been reset successfully. You can now log in with your new password.
                </AlertDescription>
              </Alert>

              <Button
                onClick={() => router.push("/auth/login")}
                className="w-full"
              >
                {t('AUTH.CONTINUE_TO_LOGIN')}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Reset password form
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-50 to-cyan-100 px-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-cyan-500 rounded-2xl mb-4">
            <Stethoscope className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">ClinicCare</h1>
          <p className="text-muted-foreground">Management System</p>
        </div>

        {/* Reset Password Form */}
        <Card>
          <CardHeader className="text-center">
            <CardTitle>{t('AUTH.SET_NEW_PASSWORD')}</CardTitle>
            <CardDescription>
              {tokenData?.userName && (
                <>Hello {tokenData.userName}, </>
              )}
              {t('AUTH.NEW_PASSWORD_DESCRIPTION')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Token expiry warning */}
            {tokenData?.expiresIn && tokenData.expiresIn < 10 && (
              <Alert className="mb-4 border-orange-300 bg-orange-50">
                <Timer className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-800">
                  <strong>Warning:</strong> This reset link expires in {tokenData.expiresIn} minute{tokenData.expiresIn !== 1 ? 's' : ''}.
                </AlertDescription>
              </Alert>
            )}

            {resetError && (
              <Alert className="mb-6 border-red-300 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  {resetError}
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="newPassword" className="text-sm font-medium">
                  {t('AUTH.NEW_PASSWORD')}
                </label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder={t('AUTH.ENTER_NEW_PASSWORD_PLACEHOLDER')}
                    error={errors.newPassword?.message}
                    {...register("newPassword", {
                      required: "Password is required",
                      minLength: {
                        value: 8,
                        message: "Password must be at least 8 characters",
                      },
                      pattern: {
                        value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
                        message: "Password must contain uppercase, lowercase, number, and special character",
                      },
                    })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {/* Password strength indicator */}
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
                    <p className="text-xs text-muted-foreground">
                      {passwordStrength.feedback}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-sm font-medium">
                  {t('AUTH.CONFIRM_NEW_PASSWORD')}
                </label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder={t('AUTH.CONFIRM_NEW_PASSWORD_PLACEHOLDER')}
                    error={errors.confirmPassword?.message}
                    {...register("confirmPassword", {
                      required: "Please confirm your password",
                      validate: (value) =>
                        value === newPassword || "Passwords do not match",
                    })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <Button
                  type="submit"
                  className="w-full"
                  loading={isResetting}
                  disabled={isResetting || passwordStrength.score < 3}
                >
                  {isResetting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      {t('AUTH.RESETTING_PASSWORD')}
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 mr-2" />
                      {t('AUTH.RESET_PASSWORD_BUTTON')}
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.push("/auth/login")}
                  className="w-full"
                  disabled={isResetting}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  {t('AUTH.BACK_TO_LOGIN')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Security Requirements */}
        <Card className="border-gray-200 bg-gray-50">
          <CardHeader>
            <CardTitle className="text-sm">{t('AUTH.PASSWORD_REQUIREMENTS')}</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2 text-sm">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${newPassword && newPassword.length >= 8 ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className={newPassword && newPassword.length >= 8 ? 'text-green-700' : 'text-gray-600'}>
                  At least 8 characters
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${newPassword && /[A-Z]/.test(newPassword) ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className={newPassword && /[A-Z]/.test(newPassword) ? 'text-green-700' : 'text-gray-600'}>
                  One uppercase letter
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${newPassword && /[a-z]/.test(newPassword) ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className={newPassword && /[a-z]/.test(newPassword) ? 'text-green-700' : 'text-gray-600'}>
                  One lowercase letter
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${newPassword && /\d/.test(newPassword) ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className={newPassword && /\d/.test(newPassword) ? 'text-green-700' : 'text-gray-600'}>
                  One number
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${newPassword && /[@$!%*?&]/.test(newPassword) ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className={newPassword && /[@$!%*?&]/.test(newPassword) ? 'text-green-700' : 'text-gray-600'}>
                  One special character (@$!%*?&)
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-50 to-cyan-100">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500" />
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}