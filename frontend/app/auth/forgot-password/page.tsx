"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useForgotPasswordMutation } from "@/store/api/authApi";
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
import { Stethoscope, ArrowLeft, Mail, CheckCircle, AlertCircle } from "lucide-react";

interface ForgotPasswordForm {
  email: string;
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<ForgotPasswordForm>();

  const onSubmit = async (data: ForgotPasswordForm) => {
    try {
      setSubmitError(null);
      
      const response = await forgotPassword(data).unwrap();
      
      // Show success state
      setIsSubmitted(true);
      
      // In development, show preview URL
      if (response.previewUrl) {
        setPreviewUrl(response.previewUrl);
      }
      
    } catch (error: any) {
      console.error('Forgot password error:', error);
      setSubmitError(
        error.data?.error || t('ERRORS.FAILED_TO')
      );
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-50 to-cyan-100 px-4">
        <div className="w-full max-w-md space-y-6">
          {/* Logo */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-cyan-500 rounded-2xl mb-4">
              <Stethoscope className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">{t('NAVIGATION.CLINIC_CARE')}</h1>
            <p className="text-muted-foreground">{t('NAVIGATION.MANAGEMENT_SYSTEM')}</p>
          </div>

          {/* Success Card */}
          <Card className="border-green-200 bg-green-50">
            <CardHeader className="text-center pb-4">
              <div className="flex justify-center mb-4">
                <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <CardTitle className="text-green-800">{t('AUTH.EMAIL_SENT_SUCCESS')}</CardTitle>
              <CardDescription className="text-green-700">
                {t('AUTH.CHECK_EMAIL_INSTRUCTIONS')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert className="border-green-300 bg-green-50">
                  <Mail className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    We've sent password reset instructions to <strong>{getValues("email")}</strong>.
                    Please check your email and follow the link to reset your password.
                  </AlertDescription>
                </Alert>

                <div className="space-y-3 text-sm text-green-700">
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-1.5 h-1.5 bg-green-500 rounded-full mt-2"></span>
                    <span>The reset link will expire in <strong>1 hour</strong> for security</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-1.5 h-1.5 bg-green-500 rounded-full mt-2"></span>
                    <span>Check your spam/junk folder if you don't see the email</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-1.5 h-1.5 bg-green-500 rounded-full mt-2"></span>
                    <span>Contact support if you don't receive the email within 10 minutes</span>
                  </div>
                </div>

                {/* Development Preview Link */}
                {previewUrl && (
                  <Alert className="border-blue-300 bg-blue-50">
                    <AlertCircle className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-800">
                      <strong>Development Mode:</strong> 
                      <a 
                        href={previewUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="ml-1 underline hover:no-underline"
                      >
                        Preview the email here
                      </a>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex space-x-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => router.push("/auth/login")}
                    className="flex-1"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    {t('AUTH.BACK_TO_LOGIN')}
                  </Button>
                  <Button
                    onClick={() => {
                      setIsSubmitted(false);
                      setPreviewUrl(null);
                    }}
                    className="flex-1"
                  >
                    Send Another Email
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-50 to-cyan-100 px-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-cyan-500 rounded-2xl mb-4">
            <Stethoscope className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">{t('NAVIGATION.CLINIC_CARE')}</h1>
          <p className="text-muted-foreground">{t('NAVIGATION.MANAGEMENT_SYSTEM')}</p>
        </div>

        {/* Forgot Password Form */}
        <Card>
          <CardHeader className="text-center">
            <CardTitle>{t('AUTH.RESET_PASSWORD_TITLE')}</CardTitle>
            <CardDescription>
              {t('AUTH.RESET_PASSWORD_DESCRIPTION')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {submitError && (
              <Alert className="mb-6 border-red-300 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  {submitError}
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  {t('AUTH.EMAIL_ADDRESS')}
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder={t('AUTH.ENTER_EMAIL_PLACEHOLDER')}
                  error={errors.email?.message}
                  {...register("email", {
                    required: t('VALIDATION.EMAIL_REQUIRED'),
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: t('VALIDATION.EMAIL_INVALID'),
                    },
                  })}
                />
              </div>

              <div className="space-y-4 pt-2">
                <Button
                  type="submit"
                  className="w-full"
                  loading={isLoading}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      {t('AUTH.SENDING_EMAIL')}
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 mr-2" />
                      {t('AUTH.SEND_RESET_LINK')}
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.push("/auth/login")}
                  className="w-full"
                  disabled={isLoading}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  {t('AUTH.BACK_TO_LOGIN')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-medium text-amber-800">
                  Security Notice
                </h4>
                <div className="text-sm text-amber-700 mt-1 space-y-1">
                  <p>For your security:</p>
                  <ul className="list-disc list-inside space-y-1 mt-2">
                    <li>Reset links expire after 1 hour</li>
                    <li>Only the most recent reset link will work</li>
                    <li>We never store your password in plain text</li>
                    <li>Contact support if you need additional help</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}