"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/hooks/useTranslation";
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
  const { t } = useTranslation();

  const features = [
    {
      icon: <Users className="h-8 w-8" />,
      title: t('LANDING.FEATURES.PATIENT_MANAGEMENT'),
      description: t('LANDING.FEATURES.PATIENT_MANAGEMENT_DESC'),
    },
    {
      icon: <Calendar className="h-8 w-8" />,
      title: t('LANDING.FEATURES.SMART_SCHEDULING'),
      description: t('LANDING.FEATURES.SMART_SCHEDULING_DESC'),
    },
    {
      icon: <FileText className="h-8 w-8" />,
      title: t('LANDING.FEATURES.ELECTRONIC_HEALTH_RECORDS'),
      description: t('LANDING.FEATURES.EHR_DESC'),
    },
    {
      icon: <BarChart3 className="h-8 w-8" />,
      title: t('LANDING.FEATURES.ANALYTICS_REPORTING'),
      description: t('LANDING.FEATURES.ANALYTICS_DESC'),
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: t('LANDING.FEATURES.HIPAA_COMPLIANCE'),
      description: t('LANDING.FEATURES.HIPAA_DESC'),
    },
    {
      icon: <Smartphone className="h-8 w-8" />,
      title: t('LANDING.FEATURES.MOBILE_ACCESS'),
      description: t('LANDING.FEATURES.MOBILE_DESC'),
    },
  ];

  const benefits = [
    t('LANDING.BENEFITS.REDUCE_OVERHEAD'),
    t('LANDING.BENEFITS.PATIENT_SATISFACTION'),
    t('LANDING.BENEFITS.HIPAA_COMPLIANCE_BENEFIT'),
    t('LANDING.BENEFITS.INCREASE_REVENUE'),
    t('LANDING.BENEFITS.CARE_COORDINATION'),
    t('LANDING.BENEFITS.REAL_TIME_ANALYTICS'),
  ];

  const testimonials = [
    {
      name: t('LANDING.TESTIMONIALS.DR_SARAH_JOHNSON_NAME'),
      role: t('LANDING.TESTIMONIALS.DR_SARAH_ROLE'),
      practice: t('LANDING.TESTIMONIALS.DR_SARAH_PRACTICE'),
      content: t('LANDING.TESTIMONIALS.DR_SARAH_TESTIMONIAL'),
      rating: 5,
    },
    {
      name: t('LANDING.TESTIMONIALS.MICHAEL_CHEN_NAME'),
      role: t('LANDING.TESTIMONIALS.MICHAEL_ROLE'),
      practice: t('LANDING.TESTIMONIALS.MICHAEL_PRACTICE'),
      content: t('LANDING.TESTIMONIALS.MICHAEL_TESTIMONIAL'),
      rating: 5,
    },
    {
      name: t('LANDING.TESTIMONIALS.DR_AMANDA_NAME'),
      role: t('LANDING.TESTIMONIALS.DR_AMANDA_ROLE'),
      practice: t('LANDING.TESTIMONIALS.DR_AMANDA_PRACTICE'),
      content: t('LANDING.TESTIMONIALS.DR_AMANDA_TESTIMONIAL'),
      rating: 5,
    },
  ];

  const stats = [
    { value: t('LANDING.HERO.STATS_PROVIDERS_VALUE'), label: t('LANDING.HERO.STATS_HEALTHCARE_PROVIDERS') },
    { value: t('LANDING.HERO.STATS_PATIENTS_VALUE'), label: t('LANDING.HERO.STATS_PATIENTS_MANAGED') },
    { value: t('LANDING.HERO.STATS_UPTIME_VALUE'), label: t('LANDING.HERO.STATS_UPTIME_GUARANTEE') },
    { value: t('LANDING.HERO.STATS_SUPPORT_VALUE'), label: t('LANDING.HERO.STATS_SUPPORT_AVAILABLE') },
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
              <h1 className="font-bold text-xl text-foreground">{t('NAVIGATION.CLINIC_CARE')}</h1>
              <p className="text-xs text-muted-foreground">{t('LANDING.FOOTER.HEALTHCARE_MANAGEMENT')}</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-8">
            <a href="#features" className="text-sm font-medium hover:text-cyan-600 transition-colors">
              {t('LANDING.HEADER.FEATURES')}
            </a>
            <a href="#benefits" className="text-sm font-medium hover:text-cyan-600 transition-colors">
              {t('LANDING.HEADER.BENEFITS')}
            </a>
            <a href="#testimonials" className="text-sm font-medium hover:text-cyan-600 transition-colors">
              {t('LANDING.HEADER.TESTIMONIALS')}
            </a>
            <a href="#pricing" className="text-sm font-medium hover:text-cyan-600 transition-colors">
              {t('LANDING.HEADER.PRICING')}
            </a>
          </nav>

          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              onClick={() => router.push("/auth/login")}
            >
              {t('LANDING.HEADER.SIGN_IN')}
            </Button>
            <Button
              onClick={() => router.push("/auth/register")}
            >
              {t('LANDING.HEADER.GET_STARTED')}
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center max-w-4xl">
          <Badge variant="secondary" className="mb-6">
            <Award className="w-4 h-4 mr-2" />
            {t('LANDING.HERO.HIPAA_COMPLIANT_BADGE')}
          </Badge>
          
          <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6 leading-tight">
            {t('LANDING.HERO.MAIN_TITLE')}
            <span className="text-cyan-600"> {t('LANDING.HERO.CLINIC_CARE_HIGHLIGHT')}</span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
            {t('LANDING.HERO.DESCRIPTION')}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button 
              size="lg" 
              className="text-lg px-8 py-4"
              onClick={() => router.push("/auth/register")}
            >
              {t('LANDING.HERO.START_FREE_TRIAL')}
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              className="text-lg px-8 py-4"
              onClick={() => router.push("/auth/login")}
            >
              <Calendar className="mr-2 h-5 w-5" />
              {t('LANDING.HERO.SCHEDULE_DEMO')}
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
              {t('LANDING.FEATURES.SECTION_TITLE')}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {t('LANDING.FEATURES.SECTION_DESCRIPTION')}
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
                {t('LANDING.BENEFITS.SECTION_TITLE')}
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                {t('LANDING.BENEFITS.SECTION_DESCRIPTION')}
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
                  {t('LANDING.BENEFITS.GET_STARTED_TODAY')}
                </Button>
                <div className="flex items-center text-sm text-muted-foreground">
                  <Shield className="w-4 h-4 mr-2" />
                  {t('LANDING.BENEFITS.HIPAA_COMPLIANT_SECURE')}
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
                      <div className="font-semibold">{t('LANDING.BENEFITS.SECURE')}</div>
                      <div className="text-sm text-muted-foreground">{t('LANDING.BENEFITS.END_TO_END_ENCRYPTION')}</div>
                    </div>
                  </div>
                </Card>
                
                <Card className="p-6 border-0 shadow-md">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <Zap className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <div className="font-semibold">{t('LANDING.BENEFITS.FAST')}</div>
                      <div className="text-sm text-muted-foreground">{t('LANDING.BENEFITS.LIGHTNING_FAST_PERFORMANCE')}</div>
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
                      <div className="font-semibold">{t('LANDING.BENEFITS.ACCESSIBLE')}</div>
                      <div className="text-sm text-muted-foreground">{t('LANDING.BENEFITS.ACCESS_FROM_ANYWHERE')}</div>
                    </div>
                  </div>
                </Card>
                
                <Card className="p-6 border-0 shadow-md">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <div className="font-semibold">{t('LANDING.BENEFITS.SCALABLE')}</div>
                      <div className="text-sm text-muted-foreground">{t('LANDING.BENEFITS.GROWS_WITH_PRACTICE')}</div>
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
              {t('LANDING.TESTIMONIALS.SECTION_TITLE')}
            </h2>
            <p className="text-xl text-muted-foreground">
              {t('LANDING.TESTIMONIALS.SECTION_DESCRIPTION')}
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
              {t('LANDING.CTA.TITLE')}
            </h2>
            <p className="text-xl mb-8 opacity-90">
              {t('LANDING.CTA.DESCRIPTION')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                variant="secondary"
                className="text-lg px-8 py-4"
                onClick={() => router.push("/auth/register")}
              >
                {t('LANDING.CTA.START_FREE_TRIAL')}
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="text-lg px-8 py-4 border-white text-white hover:bg-white hover:text-cyan-600"
              >
                <Phone className="mr-2 h-5 w-5" />
                {t('LANDING.CTA.CALL_PHONE')}
              </Button>
            </div>
            <p className="text-sm mt-6 opacity-75">
              {t('LANDING.CTA.NO_CREDIT_CARD')}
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
                  <h3 className="font-bold text-lg">{t('NAVIGATION.CLINIC_CARE')}</h3>
                  <p className="text-xs text-muted-foreground">{t('LANDING.FOOTER.HEALTHCARE_MANAGEMENT')}</p>
                </div>
              </div>
              <p className="text-muted-foreground text-sm mb-4">
                {t('LANDING.FOOTER.DESCRIPTION')}
              </p>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Shield className="w-4 h-4" />
                <span>{t('LANDING.FOOTER.HIPAA_COMPLIANT')}</span>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t('LANDING.FOOTER.PRODUCT')}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-foreground transition-colors">{t('LANDING.FOOTER.FEATURES')}</a></li>
                <li><a href="#pricing" className="hover:text-foreground transition-colors">{t('LANDING.FOOTER.PRICING')}</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">{t('LANDING.FOOTER.SECURITY')}</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">{t('LANDING.FOOTER.INTEGRATIONS')}</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t('LANDING.FOOTER.SUPPORT')}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">{t('LANDING.FOOTER.HELP_CENTER')}</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">{t('LANDING.FOOTER.DOCUMENTATION')}</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">{t('LANDING.FOOTER.TRAINING')}</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">{t('LANDING.FOOTER.CONTACT_US')}</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t('LANDING.FOOTER.CONTACT')}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center">
                  <Phone className="w-4 h-4 mr-2" />
                  {t('LANDING.FOOTER.PHONE_LABEL')}
                </li>
                <li className="flex items-center">
                  <Mail className="w-4 h-4 mr-2" />
                  {t('LANDING.FOOTER.EMAIL_LABEL')}
                </li>
                <li className="flex items-center">
                  <Clock className="w-4 h-4 mr-2" />
                  {t('LANDING.FOOTER.SUPPORT_HOURS')}
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
            <p>{t('LANDING.FOOTER.COPYRIGHT')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}