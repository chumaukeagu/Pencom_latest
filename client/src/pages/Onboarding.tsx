import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { 
  CheckCircle, 
  Clock, 
  User, 
  Building, 
  Shield, 
  MessageSquare,
  FileSearch,
  Settings,
  Users,
  BarChart,
  Globe,
  Lightbulb,
  Zap,
  HelpCircle,
  Trophy,
  SkipForward,
  ArrowRight,
  ArrowLeft
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  type: 'tutorial' | 'task' | 'interactive' | 'welcome';
  component: string;
  estimatedMinutes: number;
  required: boolean;
  dependencies?: string[];
  roleSpecific?: string[];
  departmentSpecific?: number[];
}

interface OnboardingData {
  user: any;
  role: any;
  department: any;
  progress: number;
  currentStep?: string;
  completedSteps: string[];
  personalizedSteps: OnboardingStep[];
  preferences: any;
}

const stepIcons = {
  welcome: User,
  'profile-setup': User,
  'security-overview': Shield,
  'chat-basics': MessageSquare,
  'document-search': FileSearch,
  'admin-dashboard': Settings,
  'user-management': Users,
  'system-configuration': Settings,
  'team-overview': Users,
  'reports-analytics': BarChart,
  'finance-workflows': BarChart,
  'hr-processes': Users,
  'it-support-tools': Settings,
  'operations-management': Zap,
  'legal-compliance': Shield,
  'advanced-queries': Lightbulb,
  'external-integrations': Globe,
  'workflow-automation': Zap,
  'help-resources': HelpCircle,
  'onboarding-complete': Trophy
};

const OnboardingStepComponent = ({ step, onComplete, onSkip, isActive }: {
  step: OnboardingStep;
  onComplete: () => void;
  onSkip: () => void;
  isActive: boolean;
}) => {
  const Icon = stepIcons[step.id] || User;

  if (!isActive) {
    return (
      <Card className="opacity-50">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <Icon className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-base">{step.title}</CardTitle>
            <Badge variant="outline" className="ml-auto">
              {step.estimatedMinutes} min
            </Badge>
          </div>
          <CardDescription className="text-sm">{step.description}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Active step rendering based on type and component
  switch (step.component) {
    case 'WelcomeStep':
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
        >
          <Card className="border-primary">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xl">{step.title}</CardTitle>
                  <CardDescription className="mt-1">{step.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg">
                  <Trophy className="h-12 w-12 text-primary mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Welcome to PenCom Enterprise Assistant!</h3>
                  <p className="text-muted-foreground">
                    Your intelligent AI-powered assistant is ready to help you navigate enterprise operations 
                    with advanced document processing, security compliance, and departmental workflows.
                  </p>
                </div>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="text-center p-4 border rounded-lg">
                    <Shield className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <h4 className="font-medium">Secure</h4>
                    <p className="text-sm text-muted-foreground">Enterprise-grade security</p>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <Zap className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                    <h4 className="font-medium">Intelligent</h4>
                    <p className="text-sm text-muted-foreground">AI-powered assistance</p>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <Users className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                    <h4 className="font-medium">Collaborative</h4>
                    <p className="text-sm text-muted-foreground">Multi-departmental support</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button onClick={onComplete} className="gap-2">
                    Get Started <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );

    case 'ProfileSetupStep':
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
        >
          <Card className="border-primary">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>{step.title}</CardTitle>
                <Badge variant="outline">{step.estimatedMinutes} min</Badge>
              </div>
              <CardDescription>{step.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Theme Preference</h4>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">Light</Button>
                      <Button variant="outline" size="sm">Dark</Button>
                      <Button variant="outline" size="sm">Auto</Button>
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Language</h4>
                    <Button variant="outline" size="sm" className="w-full">English</Button>
                  </div>
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-3">Notification Preferences</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Email notifications</span>
                      <Button variant="outline" size="sm">On</Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Browser notifications</span>
                      <Button variant="outline" size="sm">On</Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Onboarding tips</span>
                      <Button variant="outline" size="sm">On</Button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-between">
                  {!step.required && (
                    <Button variant="ghost" onClick={onSkip} className="gap-2">
                      <SkipForward className="h-4 w-4" />
                      Skip for now
                    </Button>
                  )}
                  <Button onClick={onComplete} className="gap-2 ml-auto">
                    Save Preferences <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );

    case 'ChatBasicsStep':
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
        >
          <Card className="border-primary">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>{step.title}</CardTitle>
                <Badge variant="outline">{step.estimatedMinutes} min</Badge>
              </div>
              <CardDescription>{step.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="bg-muted/50 p-4 rounded-lg">
                  <h4 className="font-medium mb-3">Try asking the AI assistant:</h4>
                  <div className="space-y-2">
                    <div className="p-3 bg-white border rounded-lg cursor-pointer hover:shadow-sm">
                      <p className="text-sm">"What are the latest pension contribution requirements?"</p>
                    </div>
                    <div className="p-3 bg-white border rounded-lg cursor-pointer hover:shadow-sm">
                      <p className="text-sm">"Show me HR policies for employee onboarding"</p>
                    </div>
                    <div className="p-3 bg-white border rounded-lg cursor-pointer hover:shadow-sm">
                      <p className="text-sm">"What are the compliance requirements for {new Date().getFullYear()}?"</p>
                    </div>
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <MessageSquare className="h-8 w-8 text-blue-600 mb-2" />
                    <h4 className="font-medium mb-2">Natural Conversation</h4>
                    <p className="text-sm text-muted-foreground">
                      Ask questions in plain English. The AI understands context and can provide detailed responses.
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <FileSearch className="h-8 w-8 text-green-600 mb-2" />
                    <h4 className="font-medium mb-2">Document Search</h4>
                    <p className="text-sm text-muted-foreground">
                      Reference specific policies, regulations, and documents in your questions.
                    </p>
                  </div>
                </div>

                <div className="flex justify-between">
                  {!step.required && (
                    <Button variant="ghost" onClick={onSkip} className="gap-2">
                      <SkipForward className="h-4 w-4" />
                      Skip Tutorial
                    </Button>
                  )}
                  <Button onClick={onComplete} className="gap-2 ml-auto">
                    I'm Ready to Chat <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );

    case 'CompletionStep':
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
        >
          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50">
            <CardHeader className="text-center">
              <div className="mx-auto p-3 bg-green-100 rounded-full w-fit mb-4">
                <Trophy className="h-12 w-12 text-green-600" />
              </div>
              <CardTitle className="text-2xl text-green-800">{step.title}</CardTitle>
              <CardDescription className="text-green-700">{step.description}</CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <div className="space-y-4">
                <p className="text-lg">
                  🎉 You've successfully completed your personalized onboarding journey!
                </p>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="p-4 bg-white/50 rounded-lg">
                    <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <p className="font-medium">Profile Setup</p>
                    <p className="text-sm text-muted-foreground">Preferences configured</p>
                  </div>
                  <div className="p-4 bg-white/50 rounded-lg">
                    <Shield className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <p className="font-medium">Security Training</p>
                    <p className="text-sm text-muted-foreground">Protocols understood</p>
                  </div>
                  <div className="p-4 bg-white/50 rounded-lg">
                    <Zap className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <p className="font-medium">AI Assistant</p>
                    <p className="text-sm text-muted-foreground">Ready to help</p>
                  </div>
                </div>
                <Button onClick={onComplete} size="lg" className="gap-2">
                  Start Using PenCom Assistant <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );

    default:
      return (
        <Card className="border-primary">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Icon className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>{step.title}</CardTitle>
              <Badge variant="outline">{step.estimatedMinutes} min</Badge>
            </div>
            <CardDescription>{step.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">
                This step will guide you through {step.title.toLowerCase()}.
              </p>
              <div className="flex justify-between">
                {!step.required && (
                  <Button variant="ghost" onClick={onSkip} className="gap-2">
                    <SkipForward className="h-4 w-4" />
                    Skip Step
                  </Button>
                )}
                <Button onClick={onComplete} className="gap-2 ml-auto">
                  Complete Step <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      );
  }
};

export default function OnboardingPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Fetch onboarding status
  const { data: onboardingData, isLoading, error } = useQuery<OnboardingData>({
    queryKey: ['/api/onboarding/status'],
    retry: false,
  });

  // Complete step mutation
  const completeStepMutation = useMutation({
    mutationFn: async (stepId: string) => {
      return apiRequest(`/api/onboarding/steps/${stepId}/complete`, {
        method: 'POST',
        body: JSON.stringify({ stepId })
      });
    },
    onSuccess: (data, stepId) => {
      toast({
        title: "Step Completed!",
        description: `You've successfully completed this onboarding step.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/onboarding/status'] });
      
      // Move to next step
      if (onboardingData && currentStepIndex < onboardingData.personalizedSteps.length - 1) {
        setCurrentStepIndex(prev => prev + 1);
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to complete step. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Skip step mutation
  const skipStepMutation = useMutation({
    mutationFn: async (stepId: string) => {
      return apiRequest(`/api/onboarding/steps/${stepId}/skip`, {
        method: 'POST',
        body: JSON.stringify({ stepId })
      });
    },
    onSuccess: () => {
      toast({
        title: "Step Skipped",
        description: "You can always revisit this step later.",
      });
      
      // Move to next step
      if (onboardingData && currentStepIndex < onboardingData.personalizedSteps.length - 1) {
        setCurrentStepIndex(prev => prev + 1);
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to skip step. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Find current step based on onboarding data
  useEffect(() => {
    if (onboardingData && onboardingData.currentStep) {
      const stepIndex = onboardingData.personalizedSteps.findIndex(
        step => step.id === onboardingData.currentStep
      );
      if (stepIndex !== -1) {
        setCurrentStepIndex(stepIndex);
      }
    }
  }, [onboardingData]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-16">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading your personalized onboarding...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !onboardingData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-16">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg inline-block">
              <p className="text-red-700">Failed to load onboarding data. Please refresh the page.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentStep = onboardingData.personalizedSteps[currentStepIndex];
  const completedCount = onboardingData.completedSteps.length;
  const totalCount = onboardingData.personalizedSteps.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold">Welcome, {onboardingData.user.firstName}!</h1>
              <p className="text-muted-foreground">
                {onboardingData.role.name} • {onboardingData.department.name}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-primary">{onboardingData.progress}%</p>
              <p className="text-sm text-muted-foreground">Complete</p>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center gap-4 mb-4">
              <Progress value={onboardingData.progress} className="flex-1" />
              <span className="text-sm text-muted-foreground">
                {completedCount} of {totalCount} steps
              </span>
            </div>
            
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Role-specific guidance
              </div>
              <div className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                Department customization
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                ~{onboardingData.personalizedSteps.reduce((acc, step) => acc + step.estimatedMinutes, 0)} minutes total
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Steps Overview */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Onboarding Journey</CardTitle>
                <CardDescription>
                  Personalized steps for your role and department
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {onboardingData.personalizedSteps.map((step, index) => {
                    const isCompleted = onboardingData.completedSteps.includes(step.id);
                    const isCurrent = index === currentStepIndex;
                    const Icon = stepIcons[step.id] || User;

                    return (
                      <div
                        key={step.id}
                        className={`p-3 rounded-lg border transition-colors cursor-pointer ${
                          isCurrent 
                            ? 'border-primary bg-primary/5' 
                            : isCompleted 
                              ? 'border-green-200 bg-green-50' 
                              : 'border-muted hover:border-muted-foreground/20'
                        }`}
                        onClick={() => setCurrentStepIndex(index)}
                      >
                        <div className="flex items-center gap-3">
                          {isCompleted ? (
                            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                          ) : (
                            <Icon className={`h-5 w-5 flex-shrink-0 ${
                              isCurrent ? 'text-primary' : 'text-muted-foreground'
                            }`} />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className={`font-medium text-sm truncate ${
                              isCurrent ? 'text-primary' : isCompleted ? 'text-green-700' : 'text-foreground'
                            }`}>
                              {step.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant={step.required ? "default" : "secondary"} className="text-xs">
                                {step.required ? "Required" : "Optional"}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {step.estimatedMinutes}m
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Current Step */}
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              {currentStep && (
                <OnboardingStepComponent
                  key={currentStep.id}
                  step={currentStep}
                  isActive={true}
                  onComplete={() => completeStepMutation.mutate(currentStep.id)}
                  onSkip={() => skipStepMutation.mutate(currentStep.id)}
                />
              )}
            </AnimatePresence>

            {/* Navigation */}
            <div className="flex justify-between mt-6">
              <Button
                variant="ghost"
                onClick={() => setCurrentStepIndex(prev => Math.max(0, prev - 1))}
                disabled={currentStepIndex === 0}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </Button>

              <Button
                variant="ghost"
                onClick={() => setCurrentStepIndex(prev => 
                  Math.min(onboardingData.personalizedSteps.length - 1, prev + 1)
                )}
                disabled={currentStepIndex === onboardingData.personalizedSteps.length - 1}
                className="gap-2"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}