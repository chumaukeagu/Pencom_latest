import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { X, PlayCircle, CheckCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface OnboardingData {
  progress: number;
  currentStep?: string;
  completedSteps: string[];
  personalizedSteps: any[];
}

export default function OnboardingIndicator() {
  const [, setLocation] = useLocation();
  const [isDismissed, setIsDismissed] = useState(false);

  // Fetch onboarding status
  const { data: onboardingData, isLoading } = useQuery<OnboardingData>({
    queryKey: ['/api/onboarding/status'],
    retry: false,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Don't show if loading, dismissed, or onboarding is complete
  if (isLoading || isDismissed || !onboardingData || onboardingData.progress >= 100) {
    return null;
  }

  // Don't show if already on onboarding page
  if (window.location.pathname === '/onboarding') {
    return null;
  }

  const completedCount = onboardingData.completedSteps.length;
  const totalCount = onboardingData.personalizedSteps.length;
  const remainingSteps = totalCount - completedCount;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -100 }}
        className="fixed top-4 right-4 z-50 max-w-sm"
      >
        <Card className="border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <PlayCircle className="h-5 w-5 text-orange-600" />
                <CardTitle className="text-base text-orange-800">
                  Complete Your Setup
                </CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsDismissed(true)}
                className="h-6 w-6 p-0 hover:bg-orange-100"
              >
                <X className="h-4 w-4 text-orange-600" />
              </Button>
            </div>
            <CardDescription className="text-orange-700">
              {remainingSteps} step{remainingSteps !== 1 ? 's' : ''} remaining to unlock all features
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-orange-700">Progress</span>
                  <span className="font-medium text-orange-800">
                    {onboardingData.progress}%
                  </span>
                </div>
                <Progress 
                  value={onboardingData.progress} 
                  className="bg-orange-100 [&>div]:bg-orange-500"
                />
                <div className="flex justify-between text-xs text-orange-600">
                  <span>{completedCount} completed</span>
                  <span>{totalCount} total</span>
                </div>
              </div>

              {onboardingData.currentStep && (
                <div className="p-3 bg-white/70 rounded-lg border border-orange-200">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-orange-800">Next Step</span>
                  </div>
                  <p className="text-xs text-orange-700">
                    Continue your personalized onboarding journey
                  </p>
                </div>
              )}

              <div className="flex gap-2">
                <Button 
                  onClick={() => setLocation('/onboarding')}
                  size="sm"
                  className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                >
                  Continue Setup
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsDismissed(true)}
                  className="border-orange-200 text-orange-700 hover:bg-orange-100"
                >
                  Later
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}