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

interface LoginForm {
  email: string;
  password: string;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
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
      let title = "Please Log In";
      let description = "Please log in to continue.";
      let type: 'info' | 'warning' | 'error' = 'info';

      switch (reason) {
        case 'timeout':
          title = "Session Timeout";
          description = "Your session has expired due to inactivity. Please log in again to continue.";
          type = 'warning';
          break;
        case 'expired':
          title = "Session Expired";
          description = "Your session has expired for security reasons. Please log in again.";
          type = 'error';
          break;
        case 'refresh-failed':
          title = "Authentication Error";
          description = "Unable to refresh your session. Please log in again.";
          type = 'error';
          break;
        case 'unauthorized':
          title = "Access Required";
          description = "Please log in to access this area of the application.";
          type = 'info';
          break;
        case 'manual':
          title = "Logged Out";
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
          title: "Welcome back!",
          description: "You have been successfully logged in.",
          type: "success",
        })
      );

      // Redirect to appropriate dashboard based on user role
      const dashboardRoute = getDashboardRoute(response.user.role);
      router.push(dashboardRoute);
    } catch (error: any) {
      dispatch(
        addToast({
          title: "Login Failed",
          description: error.data?.error || "Invalid email or password",
          type: "error",
        })
      );
    }
  };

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

        {/* Login Form */}
        <Card>
          <CardHeader className="text-center">
            <CardTitle>Welcome Back</CardTitle>
            <CardDescription>
              Sign in to your account to continue
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  error={errors.email?.message}
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Please enter a valid email",
                    },
                  })}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    error={errors.password?.message}
                    {...register("password", {
                      required: "Password is required",
                      minLength: {
                        value: 1,
                        message: "Password is required",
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
              </div>

              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  variant="link"
                  className="px-0 text-sm"
                  onClick={() => router.push("/auth/forgot-password")}
                >
                  Forgot password?
                </Button>
              </div>

              <Button
                type="submit"
                className="w-full"
                loading={isLoading}
                disabled={isLoading}
              >
                Sign In
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                Don't have an account?{" "}
                <Button
                  variant="link"
                  className="p-0 font-medium"
                  onClick={() => router.push("/auth/register")}
                >
                  Sign up
                </Button>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <Card className="border-cyan-200 bg-cyan-50">
          <CardContent className="pt-6">
            <div className="flex items-start space-x-3">
              <Shield className="h-5 w-5 text-cyan-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-medium text-cyan-800">
                  Secure Healthcare Platform
                </h4>
                <p className="text-sm text-cyan-700 mt-1">
                  This system is HIPAA compliant and uses enterprise-grade
                  security to protect patient data.
                </p>
                <div className="flex items-center gap-4 mt-3 text-xs text-cyan-600">
                  <span>✓ HIPAA Compliant</span>
                  <span>✓ End-to-End Encrypted</span>
                  <span>✓ Audit Logged</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Demo Accounts */}
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-sm">Demo Accounts</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Super Admin:</span>
                <span className="font-mono">admin@clinic.com</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Clinic Admin:</span>
                <span className="font-mono">clinic@example.com</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Staff:</span>
                <span className="font-mono">staff@example.com</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Patient:</span>
                <span className="font-mono">patient@example.com</span>
              </div>
              <div className="flex justify-between mt-2 pt-2 border-t">
                <span className="text-muted-foreground">Password:</span>
                <span className="font-mono">Demo123!@#</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
