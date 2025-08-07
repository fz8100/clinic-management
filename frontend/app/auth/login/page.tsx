"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { useLoginMutation } from "@/store/api/authApi";
import {
  setCredentials,
  selectIsAuthenticated,
  selectUserRole,
} from "@/store/slices/authSlice";
import { addToast } from "@/store/slices/uiSlice";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Stethoscope, Shield, Eye, EyeOff } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

interface LoginForm {
  email: string;
  password: string;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const { t } = useTranslation();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const [showPassword, setShowPassword] = useState(false);
  const [login, { isLoading }] = useLoginMutation();
  const userRole = useAppSelector(selectUserRole);

  // Dashboard routing - all roles go to /dashboard
  const getDashboardRoute = (role: string | null) => {
    if (role && ['super_admin', 'clinic_admin', 'staff', 'patient'].includes(role)) {
      return '/dashboard';
    }
    return '/auth/login';
  };

  const route = getDashboardRoute(userRole);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  useEffect(() => {
    if (isAuthenticated) {
      router.push(route);
    }
  }, [isAuthenticated, router, route]);

  useEffect(() => {
    const reason = searchParams.get("reason");
    
    if (reason) {
      let title = t('AUTH.PLEASE_LOG_IN');
      let description = "Please log in to continue.";
      let type: 'info' | 'warning' | 'error' = 'info';

      switch (reason) {
        case 'timeout':
          title = t('AUTH.SESSION_TIMEOUT');
          description = t('AUTH.SESSION_TIMEOUT_MESSAGE');
          type = 'warning';
          break;
        case 'expired':
          title = t('AUTH.SESSION_EXPIRED');
          description = "Your session has expired for security reasons. Please log in again.";
          type = 'error';
          break;
        case 'refresh-failed':
          title = t('AUTH.AUTHENTICATION_ERROR');
          description = "Unable to refresh your session. Please log in again.";
          type = 'error';
          break;
        case 'unauthorized':
          title = t('AUTH.ACCESS_REQUIRED');
          description = "Please log in to access this area of the application.";
          type = 'info';
          break;
        case 'manual':
          title = t('AUTH.LOGGED_OUT');
          description = "You have been successfully logged out.";
          type = 'info';
          break;
        default:
          break;
      }

      dispatch(addToast({ title, description, type }));
    }
  }, [searchParams, dispatch]);

  const onSubmit = async (data: LoginForm) => {
    try {
      const response = await login(data).unwrap();

      dispatch(
        setCredentials({
          user: response.user,
          accessToken: response.accessToken,
          refreshToken: response.refreshToken,
          expiresIn: response.expiresIn,
        })
      );

      dispatch(
        addToast({
          title: t('AUTH.WELCOME_BACK_SUCCESS'),
          description: t('AUTH.LOGIN_SUCCESS_MESSAGE'),
          type: "success",
        })
      );

      // Redirect to appropriate dashboard based on user role
      const dashboardRoute = getDashboardRoute(response.user.role);
      router.push(dashboardRoute);
    } catch (error: any) {
      dispatch(
        addToast({
          title: t('AUTH.LOGIN_FAILED'),
          description: error.data?.error || t('AUTH.INVALID_CREDENTIALS'),
          type: "error",
        })
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-cyan-50 to-blue-50 px-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
      <div className="absolute top-1/4 -left-12 w-64 h-64 bg-gradient-to-r from-cyan-300 to-blue-300 rounded-full opacity-20 blur-3xl animate-pulse"></div>
      <div className="absolute bottom-1/4 -right-12 w-64 h-64 bg-gradient-to-l from-blue-300 to-indigo-300 rounded-full opacity-20 blur-3xl animate-pulse delay-1000"></div>
      
      <div className="w-full max-w-md space-y-8 relative z-10">
        {/* Logo */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-3xl mb-6 shadow-lg shadow-cyan-500/25 hover:shadow-xl hover:shadow-cyan-500/30 transition-all duration-300 hover:scale-105">
            <Stethoscope className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">{t('AUTH.CLINIC_CARE')}</h1>
          <p className="text-gray-600 text-lg mt-2">{t('AUTH.MANAGEMENT_SYSTEM')}</p>
        </div>

        {/* Login Form */}
        <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-2xl shadow-gray-500/10 hover:shadow-3xl hover:shadow-gray-500/15 transition-all duration-500">
          <CardHeader className="text-center pb-8">
            <CardTitle className="text-2xl font-bold text-gray-900 mb-2">{t('AUTH.WELCOME_BACK')}</CardTitle>
            <CardDescription className="text-gray-600 text-base">
              {t('AUTH.SIGN_IN_DESCRIPTION')}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="space-y-3">
                <label htmlFor="email" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <div className="w-2 h-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"></div>
                  {t('AUTH.EMAIL_ADDRESS')}
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder={t('AUTH.ENTER_EMAIL_PLACEHOLDER')}
                  error={errors.email?.message}
                  className="h-12 text-base transition-all duration-200 focus:scale-[1.02] focus:shadow-lg focus:shadow-cyan-500/20"
                  {...register("email", {
                    required: t('VALIDATION.EMAIL_REQUIRED'),
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: t('VALIDATION.EMAIL_INVALID'),
                    },
                  })}
                />
              </div>

              <div className="space-y-3">
                <label htmlFor="password" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <div className="w-2 h-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"></div>
                  {t('AUTH.PASSWORD')}
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t('AUTH.ENTER_PASSWORD_PLACEHOLDER')}
                    error={errors.password?.message}
                    className="h-12 text-base transition-all duration-200 focus:scale-[1.02] focus:shadow-lg focus:shadow-cyan-500/20 pr-12"
                    {...register("password", {
                      required: t('VALIDATION.PASSWORD_REQUIRED'),
                      minLength: {
                        value: 1,
                        message: t('VALIDATION.PASSWORD_REQUIRED'),
                      },
                    })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent text-gray-500 hover:text-gray-700"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between py-2">
                <Button
                  type="button"
                  variant="link"
                  className="px-0 text-sm text-cyan-600 hover:text-cyan-700 font-medium"
                  onClick={() => router.push("/auth/forgot-password")}
                >
                  {t('AUTH.FORGOT_PASSWORD')}
                </Button>
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg shadow-cyan-500/25 hover:shadow-xl hover:shadow-cyan-500/30 transition-all duration-300 hover:scale-[1.02]"
                loading={isLoading}
                disabled={isLoading}
              >
                {t('AUTH.SIGN_IN')}
              </Button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-gray-600">
                {t('AUTH.NO_ACCOUNT')}{" "}
                <Button
                  variant="link"
                  className="p-0 font-semibold text-cyan-600 hover:text-cyan-700 hover:underline"
                  onClick={() => router.push("/auth/register")}
                >
                  {t('AUTH.SIGN_UP')}
                </Button>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <Card className="backdrop-blur-sm bg-gradient-to-br from-cyan-50/80 to-blue-50/80 border-0 shadow-lg">
          <CardContent className="pt-6">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <div>
                <h4 className="text-base font-semibold text-gray-800">
                  {t('AUTH.SECURE_PLATFORM_TITLE')}
                </h4>
                <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                  {t('AUTH.SECURITY_DESCRIPTION')}
                </p>
                <div className="flex flex-wrap items-center gap-4 mt-4 text-xs text-gray-700">
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                    <span>{t('AUTH.HIPAA_COMPLIANT')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                    <span>{t('AUTH.END_TO_END_ENCRYPTED')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                    <span>{t('AUTH.AUDIT_LOGGED')}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Demo Accounts */}
        <Card className="backdrop-blur-sm bg-white/60 border-2 border-dashed border-gray-300 hover:border-gray-400 transition-colors duration-300">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold text-gray-800 flex items-center gap-2">
              <div className="w-2 h-2 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"></div>
              {t('AUTH.DEMO_ACCOUNTS')}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid gap-3 text-sm">
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-600 font-medium">{t('AUTH.SUPER_ADMIN_LABEL')}</span>
                <span className="font-mono text-gray-800 bg-gray-100 px-2 py-1 rounded text-xs">admin@clinic.com</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-600 font-medium">{t('AUTH.CLINIC_ADMIN_LABEL')}</span>
                <span className="font-mono text-gray-800 bg-gray-100 px-2 py-1 rounded text-xs">clinic@example.com</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-600 font-medium">{t('AUTH.STAFF_LABEL')}</span>
                <span className="font-mono text-gray-800 bg-gray-100 px-2 py-1 rounded text-xs">staff@example.com</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-600 font-medium">{t('AUTH.PATIENT_LABEL')}</span>
                <span className="font-mono text-gray-800 bg-gray-100 px-2 py-1 rounded text-xs">patient@example.com</span>
              </div>
              <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-200">
                <span className="text-gray-600 font-medium">{t('AUTH.PASSWORD_LABEL')}</span>
                <span className="font-mono text-gray-800 bg-gray-100 px-2 py-1 rounded text-xs">Demo123!@#</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
