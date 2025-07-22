"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Stethoscope,
  Shield,
  Users,
  Calendar,
  FileText,
  BarChart3,
  CheckCircle,
  Star,
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  Clock,
  Heart,
  Lock,
  Zap,
  Globe,
  Award,
  TrendingUp,
  Database,
  Smartphone,
} from "lucide-react";

export default function LandingPage() {
  const router = useRouter();

  const features = [
    {
      icon: <Users className="h-8 w-8" />,
      title: "Patient Management",
      description: "Complete patient records with HIPAA-compliant data security and easy access to medical histories.",
    },
    {
      icon: <Calendar className="h-8 w-8" />,
      title: "Smart Scheduling",
      description: "Automated appointment booking with conflict detection, reminders, and staff availability tracking.",
    },
    {
      icon: <FileText className="h-8 w-8" />,
      title: "Electronic Health Records",
      description: "Comprehensive EHR system with treatment notes, prescriptions, and secure file management.",
    },
    {
      icon: <BarChart3 className="h-8 w-8" />,
      title: "Analytics & Reporting",
      description: "Real-time insights into practice performance, revenue tracking, and patient engagement metrics.",
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: "HIPAA Compliance",
      description: "Built-in security measures with audit trails, encryption, and compliance monitoring.",
    },
    {
      icon: <Smartphone className="h-8 w-8" />,
      title: "Mobile Access",
      description: "Access your practice management system from anywhere with our responsive mobile interface.",
    },
  ];

  const benefits = [
    "Reduce administrative overhead by up to 60%",
    "Improve patient satisfaction with streamlined workflows",
    "Ensure 100% HIPAA compliance with automated audits",
    "Increase revenue with optimized billing and scheduling",
    "Enhance care coordination across your entire team",
    "Access real-time analytics for better decision making",
  ];

  const testimonials = [
    {
      name: "Dr. Sarah Johnson",
      role: "Family Medicine Physician",
      practice: "Johnson Family Health",
      content: "ClinicCare has transformed how we manage our practice. The intuitive interface and comprehensive features have saved us hours every day.",
      rating: 5,
    },
    {
      name: "Michael Chen",
      role: "Practice Administrator",
      practice: "Central Medical Group",
      content: "The reporting and analytics features give us insights we never had before. Our efficiency has improved dramatically since implementing ClinicCare.",
      rating: 5,
    },
    {
      name: "Dr. Amanda Rodriguez",
      role: "Pediatrician",
      practice: "Sunshine Pediatrics",
      content: "Patient management has never been easier. The HIPAA compliance features give us peace of mind while the interface keeps our team productive.",
      rating: 5,
    },
  ];

  const stats = [
    { value: "10,000+", label: "Healthcare Providers" },
    { value: "500,000+", label: "Patients Managed" },
    { value: "99.9%", label: "Uptime Guarantee" },
    { value: "24/7", label: "Support Available" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="flex items-center justify-center w-10 h-10 bg-cyan-500 rounded-xl">
              <Stethoscope className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-xl text-foreground">ClinicCare</h1>
              <p className="text-xs text-muted-foreground">Healthcare Management</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-8">
            <a href="#features" className="text-sm font-medium hover:text-cyan-600 transition-colors">
              Features
            </a>
            <a href="#benefits" className="text-sm font-medium hover:text-cyan-600 transition-colors">
              Benefits
            </a>
            <a href="#testimonials" className="text-sm font-medium hover:text-cyan-600 transition-colors">
              Testimonials
            </a>
            <a href="#pricing" className="text-sm font-medium hover:text-cyan-600 transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              onClick={() => router.push("/auth/login")}
            >
              Sign In
            </Button>
            <Button
              onClick={() => router.push("/auth/register")}
            >
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center max-w-4xl">
          <Badge variant="secondary" className="mb-6">
            <Award className="w-4 h-4 mr-2" />
            HIPAA Compliant Healthcare Management
          </Badge>
          
          <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6 leading-tight">
            Transform Your Healthcare Practice with 
            <span className="text-cyan-600"> ClinicCare</span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
            Streamline patient management, appointments, and medical records with our comprehensive, 
            HIPAA-compliant healthcare management system trusted by thousands of providers.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button 
              size="lg" 
              className="text-lg px-8 py-4"
              onClick={() => router.push("/auth/register")}
            >
              Start Free Trial
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              className="text-lg px-8 py-4"
              onClick={() => router.push("/auth/login")}
            >
              <Calendar className="mr-2 h-5 w-5" />
              Schedule Demo
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl font-bold text-cyan-600 mb-2">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Everything You Need to Run Your Practice
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Our comprehensive suite of tools helps healthcare providers deliver better care 
              while reducing administrative burden.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="h-full border-0 shadow-md hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="w-16 h-16 bg-cyan-100 rounded-2xl flex items-center justify-center text-cyan-600 mb-4">
                    {feature.icon}
                  </div>
                  <CardTitle className="text-xl mb-2">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
                Why Healthcare Providers Choose ClinicCare
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Join thousands of healthcare providers who have transformed their practice 
                management with our comprehensive, secure, and user-friendly platform.
              </p>
              
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                    <p className="text-muted-foreground">{benefit}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex items-center space-x-4">
                <Button 
                  size="lg"
                  onClick={() => router.push("/auth/register")}
                >
                  Get Started Today
                </Button>
                <div className="flex items-center text-sm text-muted-foreground">
                  <Shield className="w-4 h-4 mr-2" />
                  HIPAA Compliant & Secure
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-6">
                <Card className="p-6 border-0 shadow-md">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Lock className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <div className="font-semibold">Secure</div>
                      <div className="text-sm text-muted-foreground">End-to-end encryption</div>
                    </div>
                  </div>
                </Card>
                
                <Card className="p-6 border-0 shadow-md">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <Zap className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <div className="font-semibold">Fast</div>
                      <div className="text-sm text-muted-foreground">Lightning-fast performance</div>
                    </div>
                  </div>
                </Card>
              </div>
              
              <div className="space-y-6 mt-8">
                <Card className="p-6 border-0 shadow-md">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Globe className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <div className="font-semibold">Accessible</div>
                      <div className="text-sm text-muted-foreground">Access from anywhere</div>
                    </div>
                  </div>
                </Card>
                
                <Card className="p-6 border-0 shadow-md">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <div className="font-semibold">Scalable</div>
                      <div className="text-sm text-muted-foreground">Grows with your practice</div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-20 px-4 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Trusted by Healthcare Professionals
            </h2>
            <p className="text-xl text-muted-foreground">
              See what healthcare providers are saying about ClinicCare
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="border-0 shadow-md">
                <CardContent className="pt-6">
                  <div className="flex items-center mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <p className="text-muted-foreground mb-6 italic">
                    "{testimonial.content}"
                  </p>
                  <div className="border-t pt-4">
                    <div className="font-semibold text-sm">{testimonial.name}</div>
                    <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                    <div className="text-xs text-muted-foreground">{testimonial.practice}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <div className="bg-gradient-to-r from-cyan-500 to-blue-600 rounded-3xl p-12 text-white">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Ready to Transform Your Practice?
            </h2>
            <p className="text-xl mb-8 opacity-90">
              Join thousands of healthcare providers who trust ClinicCare with their practice management.
              Start your free trial today and experience the difference.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                variant="secondary"
                className="text-lg px-8 py-4"
                onClick={() => router.push("/auth/register")}
              >
                Start Free 30-Day Trial
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="text-lg px-8 py-4 border-white text-white hover:bg-white hover:text-cyan-600"
              >
                <Phone className="mr-2 h-5 w-5" />
                Call (555) 123-4567
              </Button>
            </div>
            <p className="text-sm mt-6 opacity-75">
              No credit card required • HIPAA compliant • 24/7 support
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-muted/50 border-t py-12 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-6">
                <div className="flex items-center justify-center w-10 h-10 bg-cyan-500 rounded-xl">
                  <Stethoscope className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">ClinicCare</h3>
                  <p className="text-xs text-muted-foreground">Healthcare Management</p>
                </div>
              </div>
              <p className="text-muted-foreground text-sm mb-4">
                Empowering healthcare providers with secure, efficient, and comprehensive practice management solutions.
              </p>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Shield className="w-4 h-4" />
                <span>HIPAA Compliant</span>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
                <li><a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Security</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Integrations</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Training</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Contact Us</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center">
                  <Phone className="w-4 h-4 mr-2" />
                  (555) 123-4567
                </li>
                <li className="flex items-center">
                  <Mail className="w-4 h-4 mr-2" />
                  support@cliniccare.com
                </li>
                <li className="flex items-center">
                  <Clock className="w-4 h-4 mr-2" />
                  24/7 Support
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2024 ClinicCare. All rights reserved. | Privacy Policy | Terms of Service | HIPAA Compliance</p>
          </div>
        </div>
      </footer>
    </div>
  );
}