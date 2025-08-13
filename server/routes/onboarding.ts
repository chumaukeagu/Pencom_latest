import express from 'express';
import { requireAuth, type AuthenticatedRequest } from '../services/auth';
import { OnboardingService } from '../services/onboarding';
import { storage } from '../storage';
import { z } from 'zod';

const router = express.Router();

// Validation schemas
const markStepCompletedSchema = z.object({
  stepId: z.string().min(1, 'Step ID is required'),
  timeSpentMinutes: z.number().optional()
});

const updatePreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'auto']).optional(),
  language: z.string().optional(),
  timezone: z.string().optional(),
  notifications: z.object({
    email: z.boolean().optional(),
    browser: z.boolean().optional(),
    sms: z.boolean().optional(),
    onboarding: z.boolean().optional()
  }).optional(),
  onboardingPreferences: z.object({
    showHints: z.boolean().optional(),
    autoProgress: z.boolean().optional(),
    skipOptionalSteps: z.boolean().optional(),
    preferredPace: z.enum(['slow', 'normal', 'fast']).optional()
  }).optional(),
  workPreferences: z.object({
    defaultDashboard: z.string().optional(),
    showWelcomeMessage: z.boolean().optional(),
    compactMode: z.boolean().optional()
  }).optional(),
  privacySettings: z.object({
    shareAnalytics: z.boolean().optional(),
    allowPersonalization: z.boolean().optional(),
    trackUsagePatterns: z.boolean().optional()
  }).optional()
});

// Get user's onboarding status and personalized steps
router.get('/status', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user?.id) {
      return res.status(400).json({ message: 'User ID not found' });
    }

    const onboardingData = await OnboardingService.getUserOnboardingData(req.user.id);
    
    res.json({
      user: onboardingData.user,
      role: onboardingData.role,
      department: onboardingData.department,
      progress: onboardingData.progress,
      currentStep: onboardingData.currentStep,
      completedSteps: onboardingData.completedSteps,
      personalizedSteps: onboardingData.personalizedSteps,
      preferences: onboardingData.preferences
    });
  } catch (error) {
    console.error('Error fetching onboarding status:', error);
    res.status(500).json({ 
      message: 'Failed to fetch onboarding status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get all available onboarding steps (for admin/management)
router.get('/steps', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const steps = OnboardingService.getAvailableSteps();
    res.json({ steps });
  } catch (error) {
    console.error('Error fetching onboarding steps:', error);
    res.status(500).json({ message: 'Failed to fetch onboarding steps' });
  }
});

// Get specific onboarding step details
router.get('/steps/:stepId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { stepId } = req.params;
    const step = OnboardingService.getStepById(stepId);
    
    if (!step) {
      return res.status(404).json({ message: 'Onboarding step not found' });
    }
    
    res.json({ step });
  } catch (error) {
    console.error('Error fetching onboarding step:', error);
    res.status(500).json({ message: 'Failed to fetch onboarding step' });
  }
});

// Mark onboarding step as completed
router.post('/steps/:stepId/complete', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user?.id) {
      return res.status(400).json({ message: 'User ID not found' });
    }

    const { stepId } = req.params;
    const validation = markStepCompletedSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({
        message: 'Invalid input',
        errors: validation.error.errors
      });
    }

    // Verify step exists
    const step = OnboardingService.getStepById(stepId);
    if (!step) {
      return res.status(404).json({ message: 'Onboarding step not found' });
    }

    await OnboardingService.markStepCompleted(req.user.id, stepId);
    
    // Get updated onboarding data
    const updatedData = await OnboardingService.getUserOnboardingData(req.user.id);
    
    res.json({
      message: 'Step marked as completed',
      progress: updatedData.progress,
      currentStep: updatedData.currentStep,
      completedSteps: updatedData.completedSteps
    });
  } catch (error) {
    console.error('Error marking step as completed:', error);
    res.status(500).json({ 
      message: 'Failed to mark step as completed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update user preferences
router.put('/preferences', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user?.id) {
      return res.status(400).json({ message: 'User ID not found' });
    }

    const validation = updatePreferencesSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({
        message: 'Invalid preferences format',
        errors: validation.error.errors
      });
    }

    await OnboardingService.updateUserPreferences(req.user.id, validation.data);
    
    // Get updated preferences
    const updatedPreferences = await storage.getUserPreferences(req.user.id);
    
    res.json({
      message: 'Preferences updated successfully',
      preferences: updatedPreferences
    });
  } catch (error) {
    console.error('Error updating preferences:', error);
    res.status(500).json({ 
      message: 'Failed to update preferences',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Reset user onboarding (admin only or self-reset)
router.post('/reset', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user?.id) {
      return res.status(400).json({ message: 'User ID not found' });
    }

    const { userId } = req.body;
    const targetUserId = userId || req.user.id;

    // If trying to reset another user's onboarding, check admin permissions
    if (targetUserId !== req.user.id) {
      const hasPermission = await storage.checkUserPermission(req.user.id, 'users', 'manage');
      if (!hasPermission) {
        return res.status(403).json({ message: 'Insufficient permissions to reset other users onboarding' });
      }
    }

    await OnboardingService.resetUserOnboarding(targetUserId);
    
    res.json({
      message: 'Onboarding reset successfully',
      targetUserId
    });
  } catch (error) {
    console.error('Error resetting onboarding:', error);
    res.status(500).json({ 
      message: 'Failed to reset onboarding',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get onboarding analytics (admin/manager only)
router.get('/analytics', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user?.id) {
      return res.status(400).json({ message: 'User ID not found' });
    }

    // Check if user has permission to view analytics
    const hasPermission = await storage.checkUserPermission(req.user.id, 'analytics', 'read');
    if (!hasPermission) {
      return res.status(403).json({ message: 'Insufficient permissions to view onboarding analytics' });
    }

    const analytics = await OnboardingService.getOnboardingAnalytics();
    
    res.json({
      analytics
    });
  } catch (error) {
    console.error('Error fetching onboarding analytics:', error);
    res.status(500).json({ 
      message: 'Failed to fetch onboarding analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Skip optional onboarding step
router.post('/steps/:stepId/skip', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user?.id) {
      return res.status(400).json({ message: 'User ID not found' });
    }

    const { stepId } = req.params;
    
    // Verify step exists and is optional
    const step = OnboardingService.getStepById(stepId);
    if (!step) {
      return res.status(404).json({ message: 'Onboarding step not found' });
    }
    
    if (step.required) {
      return res.status(400).json({ message: 'Cannot skip required onboarding step' });
    }

    // Mark as completed but with skipped flag in audit log
    await storage.createAuditLog({
      userId: req.user.id,
      action: 'onboarding_step_skipped',
      resource: 'onboarding',
      details: { stepId, stepTitle: step.title },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent') || 'unknown'
    });
    
    // Get updated onboarding data
    const updatedData = await OnboardingService.getUserOnboardingData(req.user.id);
    
    res.json({
      message: 'Step skipped successfully',
      progress: updatedData.progress,
      currentStep: updatedData.currentStep,
      completedSteps: updatedData.completedSteps
    });
  } catch (error) {
    console.error('Error skipping onboarding step:', error);
    res.status(500).json({ 
      message: 'Failed to skip onboarding step',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

export default router;