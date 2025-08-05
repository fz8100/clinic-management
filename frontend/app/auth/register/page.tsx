"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useRegisterMutation } from "@/store/api/authApi";
import { useAppSelector } from "@/hooks/redux";
import { selectIsAuthenticated } from "@/store/slices/authSlice";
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
import { 
  Stethoscope, 
  ArrowLeft, 
  Eye, 
  EyeOff, 
  CheckCircle, 
  AlertCircle,
  User,
  Mail,
  Lock,
  Building,
  Shield
} from "lucide-react";

interface RegisterForm {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  clinicName: string;
  phoneNumber?: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isRegistrationSuccessful, setIsRegistrationSuccessful] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  
  const [register, { isLoading }] = useRegisterMutation();

  const {
    register: formRegister,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<RegisterForm>();

  const password = watch("password");

  useEffect(() => {
    if (isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, router]);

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
    const texts = ["Very Weak", "Weak", "Fair", "Good", "Strong"];

    return {
      score,
      text: texts[score - 1] || "Very Weak",
      color: colors[score - 1] || "text-red-500",
      feedback: feedback.length > 0 ? `Missing: ${feedback.join(", ")}` : "Great password!"
    };
  };

  const passwordStrength = getPasswordStrength(password || "");

  const onSubmit = async (data: RegisterForm) => {
    try {
      setRegistrationError(null);
      
      // For production, we'll create a clinic admin account
      // In a real scenario, this might also create the clinic record
      const registrationData = {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
        role: "clinic_admin" as const,
        phoneNumber: data.phoneNumber,
        // In production, you might want to create the clinic first or have a separate clinic creation process
        clinicName: data.clinicName, // This would be handled differently in a real app
      };

      const response = await register(registrationData).unwrap();
      
      setIsRegistrationSuccessful(true);
      
    } catch (error: any) {
      console.error('Registration error:', error);
      
      if (error.data?.error) {
        setRegistrationError(error.data.error);
      } else if (error.data?.errors) {
        // Handle validation errors
        const errorMessages = error.data.errors.map((err: any) => err.msg).join(", ");
        setRegistrationError(errorMessages);
      } else {
        setRegistrationError("Registration failed. Please try again.");
      }
    }
  };

  if (isRegistrationSuccessful) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-cyan-50 to-blue-50 px-4 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        <div className="absolute top-1/4 -left-12 w-64 h-64 bg-gradient-to-r from-green-300 to-emerald-300 rounded-full opacity-20 blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 -right-12 w-64 h-64 bg-gradient-to-l from-emerald-300 to-teal-300 rounded-full opacity-20 blur-3xl animate-pulse delay-1000"></div>
        
        <div className="w-full max-w-md space-y-8 relative z-10">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-3xl mb-6 shadow-lg shadow-cyan-500/25 hover:shadow-xl hover:shadow-cyan-500/30 transition-all duration-300 hover:scale-105">
              <Stethoscope className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">ClinicCare</h1>
            <p className="text-gray-600 text-lg mt-2">Management System</p>
          </div>

          <Card className="backdrop-blur-sm bg-gradient-to-br from-green-50/80 to-emerald-50/80 border-0 shadow-2xl shadow-green-500/10">
            <CardHeader className="text-center pb-6">
              <div className="flex justify-center mb-6">
                <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full shadow-lg shadow-green-500/25">
                  <CheckCircle className="w-8 h-8 text-white" />
                </div>
              </div>
              <CardTitle className="text-2xl font-bold text-green-800 mb-2">Registration Successful!</CardTitle>
              <CardDescription className="text-green-700 text-base">
                Your clinic admin account has been created
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert className="border-green-300 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    <strong>Welcome to ClinicCare!</strong> Your account has been created successfully and is pending approval by our system administrator.
                  </AlertDescription>
                </Alert>

                <div className="space-y-3 text-sm text-green-700">
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-1.5 h-1.5 bg-green-500 rounded-full mt-2"></span>
                    <span><strong>Account Status:</strong> Pending approval for security compliance</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-1.5 h-1.5 bg-green-500 rounded-full mt-2"></span>
                    <span><strong>Next Steps:</strong> You'll receive an email when your account is activated</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-1.5 h-1.5 bg-green-500 rounded-full mt-2"></span>
                    <span><strong>Timeline:</strong> Account approval typically takes 24-48 hours</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-1.5 h-1.5 bg-green-500 rounded-full mt-2"></span>
                    <span><strong>Support:</strong> Contact support if you need expedited approval</span>
                  </div>
                </div>

                <div className="flex space-x-3 pt-6">
                  <Button
                    onClick={() => router.push("/auth/login")}
                    className="flex-1 h-11 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold shadow-lg shadow-green-500/25 hover:shadow-xl hover:shadow-green-500/30 transition-all duration-300 hover:scale-[1.02]"
                  >
                    Go to Login
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/")}
                    className="flex-1 h-11 border-2 border-gray-300 hover:border-gray-400 bg-white/80 hover:bg-white transition-all duration-300 hover:scale-[1.02]"
                  >
                    Back to Home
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-cyan-50 to-blue-50 px-4 py-8 relative overflow-hidden">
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
          <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">ClinicCare</h1>
          <p className="text-gray-600 text-lg mt-2">Management System</p>
        </div>

        {/* Registration Form */}
        <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-2xl shadow-gray-500/10 hover:shadow-3xl hover:shadow-gray-500/15 transition-all duration-500">
          <CardHeader className="text-center pb-6">
            <CardTitle className="text-2xl font-bold text-gray-900 mb-2">Create Admin Account</CardTitle>
            <CardDescription className="text-gray-600 text-base">
              Set up your healthcare practice management system
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            {registrationError && (
              <Alert className="mb-6 border-red-300 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  {registrationError}
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Personal Information */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="firstName" className="text-sm font-medium flex items-center">
                    <User className="w-4 h-4 mr-1" />
                    First Name *
                  </label>
                  <Input
                    id="firstName"
                    type="text"
                    placeholder="John"
                    error={errors.firstName?.message}
                    {...formRegister("firstName", {
                      required: "First name is required",
                      minLength: {
                        value: 2,
                        message: "First name must be at least 2 characters",
                      },
                      pattern: {
                        value: /^[A-Za-z\s'-]+$/,
                        message: "First name can only contain letters, spaces, hyphens, and apostrophes",
                      },
                    })}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="lastName" className="text-sm font-medium flex items-center">
                    <User className="w-4 h-4 mr-1" />
                    Last Name *
                  </label>
                  <Input
                    id="lastName"
                    type="text"
                    placeholder="Doe"
                    error={errors.lastName?.message}
                    {...formRegister("lastName", {
                      required: "Last name is required",
                      minLength: {
                        value: 2,
                        message: "Last name must be at least 2 characters",
                      },
                      pattern: {
                        value: /^[A-Za-z\s'-]+$/,
                        message: "Last name can only contain letters, spaces, hyphens, and apostrophes",
                      },
                    })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium flex items-center">
                  <Mail className="w-4 h-4 mr-1" />
                  Email Address *
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john.doe@example.com"
                  error={errors.email?.message}
                  {...formRegister("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Please enter a valid email address",
                    },
                  })}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="clinicName" className="text-sm font-medium flex items-center">
                  <Building className="w-4 h-4 mr-1" />
                  Clinic/Practice Name *
                </label>
                <Input
                  id="clinicName"
                  type="text"
                  placeholder="Central Medical Clinic"
                  error={errors.clinicName?.message}
                  {...formRegister("clinicName", {
                    required: "Clinic name is required",
                    minLength: {
                      value: 3,
                      message: "Clinic name must be at least 3 characters",
                    },
                  })}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="phoneNumber" className="text-sm font-medium">
                  Phone Number (Optional)
                </label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  error={errors.phoneNumber?.message}
                  {...formRegister("phoneNumber", {
                    pattern: {
                      value: /^[\+]?[1-9][\d]{0,15}$/,
                      message: "Please enter a valid phone number",
                    },
                  })}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium flex items-center">
                  <Lock className="w-4 h-4 mr-1" />
                  Password *
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter a secure password"
                    error={errors.password?.message}
                    {...formRegister("password", {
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
                {password && (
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
                <label htmlFor="confirmPassword" className="text-sm font-medium flex items-center">
                  <Lock className="w-4 h-4 mr-1" />
                  Confirm Password *
                </label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm your password"
                    error={errors.confirmPassword?.message}
                    {...formRegister("confirmPassword", {
                      required: "Please confirm your password",
                      validate: (value) =>
                        value === password || "Passwords do not match",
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
                  loading={isLoading}
                  disabled={isLoading || passwordStrength.score < 3}
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      <User className="w-4 h-4 mr-2" />
                      Create Admin Account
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
                  Back to Login
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <Card className="backdrop-blur-sm bg-gradient-to-br from-blue-50/80 to-indigo-50/80 border-0 shadow-lg">
          <CardContent className="pt-6">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <div>
                <h4 className="text-base font-semibold text-gray-800">
                  Healthcare Security & Compliance
                </h4>
                <div className="text-sm text-gray-600 mt-2 space-y-2 leading-relaxed">
                  <p>Your account will be reviewed for security compliance:</p>
                  <ul className="space-y-1.5 mt-3">
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                      HIPAA compliance verification
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                      Identity and credentials validation
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                      Healthcare licensing verification
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                      Security audit trail establishment
                    </li>
                  </ul>
                  <p className="mt-4 font-semibold text-gray-800">
                    Account activation typically takes 24-48 hours.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Terms Notice */}
        <div className="text-center text-sm text-gray-600 leading-relaxed">
          By creating an account, you agree to our{" "}
          <button className="text-cyan-600 hover:text-cyan-700 underline hover:no-underline font-medium transition-colors">Terms of Service</button>{" "}
          and{" "}
          <button className="text-cyan-600 hover:text-cyan-700 underline hover:no-underline font-medium transition-colors">Privacy Policy</button>.
          <br />
          <span className="text-xs text-gray-500 mt-2 block">
            This system complies with HIPAA and healthcare data protection standards.
          </span>
        </div>
      </div>
    </div>
  );
}