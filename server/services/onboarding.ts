import { storage } from "../storage";
import { db } from "../db";
import { 
  users, 
  roles, 
  departments, 
  onboardingProgress, 
  onboardingTasks,
  userPreferences
} from "@shared/schema";
import { eq, and } from "drizzle-orm";

export interface OnboardingStep {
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

export interface UserOnboardingData {
  user: any;
  role: any;
  department: any;
  completedSteps: string[];
  currentStep?: string;
  progress: number;
  personalizedSteps: OnboardingStep[];
  preferences: any;
}

export class OnboardingService {
  // Define comprehensive onboarding steps for different roles
  private static readonly ONBOARDING_STEPS: OnboardingStep[] = [
    // Universal Welcome Steps
    {
      id: 'welcome',
      title: 'Welcome to PenCom Enterprise Assistant',
      description: 'Get introduced to your AI-powered enterprise assistant and its capabilities',
      type: 'welcome',
      component: 'WelcomeStep',
      estimatedMinutes: 3,
      required: true
    },
    {
      id: 'profile-setup',
      title: 'Complete Your Profile',
      description: 'Set up your personal preferences and work profile',
      type: 'interactive',
      component: 'ProfileSetupStep',
      estimatedMinutes: 5,
      required: true
    },
    {
      id: 'security-overview',
      title: 'Security & Privacy Briefing',
      description: 'Understand security protocols and data handling policies',
      type: 'tutorial',
      component: 'SecurityBriefingStep',
      estimatedMinutes: 4,
      required: true
    },

    // Basic User Features
    {
      id: 'chat-basics',
      title: 'Start Your First Conversation',
      description: 'Learn how to interact with the AI assistant effectively',
      type: 'interactive',
      component: 'ChatBasicsStep',
      estimatedMinutes: 6,
      required: true
    },
    {
      id: 'document-search',
      title: 'Search Policy Documents',
      description: 'Master document search and policy lookup capabilities',
      type: 'interactive',
      component: 'DocumentSearchStep',
      estimatedMinutes: 5,
      required: true
    },

    // Role-Specific Steps
    {
      id: 'admin-dashboard',
      title: 'Administrator Dashboard Tour',
      description: 'Explore administrative controls and system management features',
      type: 'tutorial',
      component: 'AdminDashboardStep',
      estimatedMinutes: 8,
      required: true,
      roleSpecific: ['Administrator']
    },
    {
      id: 'user-management',
      title: 'User & Role Management',
      description: 'Learn to manage users, roles, and permissions',
      type: 'interactive',
      component: 'UserManagementStep',
      estimatedMinutes: 10,
      required: true,
      roleSpecific: ['Administrator'],
      dependencies: ['admin-dashboard']
    },
    {
      id: 'system-configuration',
      title: 'System Configuration',
      description: 'Configure system settings, integrations, and security policies',
      type: 'interactive',
      component: 'SystemConfigStep',
      estimatedMinutes: 12,
      required: true,
      roleSpecific: ['Administrator'],
      dependencies: ['user-management']
    },

    // Manager-Specific Steps
    {
      id: 'team-overview',
      title: 'Team Management Overview',
      description: 'Understand team analytics and management capabilities',
      type: 'tutorial',
      component: 'TeamOverviewStep',
      estimatedMinutes: 6,
      required: true,
      roleSpecific: ['Finance Manager', 'HR Manager', 'Operations Manager']
    },
    {
      id: 'reports-analytics',
      title: 'Reports & Analytics',
      description: 'Generate reports and analyze departmental performance',
      type: 'interactive',
      component: 'ReportsAnalyticsStep',
      estimatedMinutes: 8,
      required: true,
      roleSpecific: ['Finance Manager', 'HR Manager', 'Operations Manager'],
      dependencies: ['team-overview']
    },

    // Department-Specific Steps
    {
      id: 'finance-workflows',
      title: 'Finance Department Workflows',
      description: 'Master finance-specific features and compliance tools',
      type: 'interactive',
      component: 'FinanceWorkflowsStep',
      estimatedMinutes: 10,
      required: true,
      departmentSpecific: [2] // Finance Department ID
    },
    {
      id: 'hr-processes',
      title: 'HR Management Processes',
      description: 'Learn HR-specific tools and employee management features',
      type: 'interactive',
      component: 'HRProcessesStep',
      estimatedMinutes: 9,
      required: true,
      departmentSpecific: [3] // HR Department ID
    },
    {
      id: 'it-support-tools',
      title: 'IT Support & Troubleshooting',
      description: 'Explore technical support tools and system diagnostics',
      type: 'interactive',
      component: 'ITSupportStep',
      estimatedMinutes: 11,
      required: true,
      departmentSpecific: [4] // IT Department ID
    },
    {
      id: 'operations-management',
      title: 'Operations Management Tools',
      description: 'Master operational workflows and process management',
      type: 'interactive',
      component: 'OperationsStep',
      estimatedMinutes: 8,
      required: true,
      departmentSpecific: [5] // Operations Department ID
    },
    {
      id: 'legal-compliance',
      title: 'Legal & Compliance Framework',
      description: 'Navigate legal tools and regulatory compliance features',
      type: 'interactive',
      component: 'LegalComplianceStep',
      estimatedMinutes: 12,
      required: true,
      departmentSpecific: [6] // Legal Department ID
    },

    // Advanced Features
    {
      id: 'advanced-queries',
      title: 'Advanced AI Queries',
      description: 'Learn advanced query techniques and context management',
      type: 'tutorial',
      component: 'AdvancedQueriesStep',
      estimatedMinutes: 7,
      required: false,
      dependencies: ['chat-basics', 'document-search']
    },
    {
      id: 'external-integrations',
      title: 'External Data Integration',
      description: 'Connect and query external data sources',
      type: 'interactive',
      component: 'ExternalIntegrationsStep',
      estimatedMinutes: 9,
      required: false,
      roleSpecific: ['Administrator', 'Finance Manager', 'HR Manager', 'Operations Manager']
    },
    {
      id: 'workflow-automation',
      title: 'Workflow Automation',
      description: 'Set up automated workflows and business processes',
      type: 'interactive',
      component: 'WorkflowAutomationStep',
      estimatedMinutes: 13,
      required: false,
      roleSpecific: ['Administrator', 'Finance Manager', 'HR Manager', 'Operations Manager'],
      dependencies: ['reports-analytics']
    },

    // Final Steps
    {
      id: 'help-resources',
      title: 'Help & Support Resources',
      description: 'Discover help documentation, support channels, and community resources',
      type: 'tutorial',
      component: 'HelpResourcesStep',
      estimatedMinutes: 4,
      required: true
    },
    {
      id: 'onboarding-complete',
      title: 'Onboarding Complete!',
      description: 'Congratulations! You\'re ready to use PenCom Enterprise Assistant',
      type: 'welcome',
      component: 'CompletionStep',
      estimatedMinutes: 2,
      required: true
    }
  ];

  static async getUserOnboardingData(userId: string): Promise<UserOnboardingData> {
    // Get user with role and department information
    const userWithDetails = await storage.getUserWithRoleAndDepartment(userId);
    
    if (!userWithDetails) {
      throw new Error('User not found');
    }

    // Get user's completed onboarding steps
    const completedSteps = await storage.getUserCompletedOnboardingSteps(userId);
    
    // Get user preferences
    const preferences = await storage.getUserPreferences(userId);

    // Generate personalized steps based on role and department
    const personalizedSteps = this.getPersonalizedSteps(
      userWithDetails.roleName, 
      userWithDetails.departmentId
    );

    // Calculate progress
    const requiredSteps = personalizedSteps.filter(step => step.required);
    const completedRequiredSteps = completedSteps.filter(stepId => 
      requiredSteps.some(step => step.id === stepId)
    );
    const progress = requiredSteps.length > 0 
      ? Math.round((completedRequiredSteps.length / requiredSteps.length) * 100)
      : 0;

    // Determine current step
    const currentStep = this.getCurrentStep(personalizedSteps, completedSteps);

    return {
      user: userWithDetails,
      role: { name: userWithDetails.roleName, level: userWithDetails.roleLevel },
      department: { 
        name: userWithDetails.departmentName, 
        code: userWithDetails.departmentCode 
      },
      completedSteps,
      currentStep: currentStep?.id,
      progress,
      personalizedSteps,
      preferences: preferences || {}
    };
  }

  private static getPersonalizedSteps(roleName: string, departmentId: number): OnboardingStep[] {
    return this.ONBOARDING_STEPS.filter(step => {
      // Include universal steps
      if (!step.roleSpecific && !step.departmentSpecific) {
        return true;
      }

      // Include role-specific steps
      if (step.roleSpecific && step.roleSpecific.includes(roleName)) {
        return true;
      }

      // Include department-specific steps
      if (step.departmentSpecific && step.departmentSpecific.includes(departmentId)) {
        return true;
      }

      return false;
    });
  }

  private static getCurrentStep(
    personalizedSteps: OnboardingStep[], 
    completedSteps: string[]
  ): OnboardingStep | undefined {
    // Find the first incomplete step that has all dependencies completed
    for (const step of personalizedSteps) {
      // Skip if already completed
      if (completedSteps.includes(step.id)) {
        continue;
      }

      // Check if dependencies are met
      if (step.dependencies && step.dependencies.length > 0) {
        const dependenciesMet = step.dependencies.every(depId => 
          completedSteps.includes(depId)
        );
        if (!dependenciesMet) {
          continue;
        }
      }

      return step;
    }

    return undefined;
  }

  static async markStepCompleted(userId: string, stepId: string): Promise<void> {
    const step = this.ONBOARDING_STEPS.find(s => s.id === stepId);
    if (!step) {
      throw new Error('Invalid onboarding step');
    }

    await storage.markOnboardingStepCompleted(userId, stepId);

    // Track completion in audit logs
    await storage.createAuditLog({
      userId,
      action: 'onboarding_step_completed',
      resource: 'onboarding',
      details: { stepId, stepTitle: step.title },
      ipAddress: '127.0.0.1', // This should be passed from request
      userAgent: 'system'
    });
  }

  static async updateUserPreferences(userId: string, preferences: any): Promise<void> {
    await storage.updateUserPreferences(userId, preferences);

    await storage.createAuditLog({
      userId,
      action: 'preferences_updated',
      resource: 'user_preferences',
      details: { preferencesUpdated: Object.keys(preferences) },
      ipAddress: '127.0.0.1',
      userAgent: 'system'
    });
  }

  static async resetUserOnboarding(userId: string): Promise<void> {
    await storage.resetUserOnboarding(userId);

    await storage.createAuditLog({
      userId,
      action: 'onboarding_reset',
      resource: 'onboarding',
      details: { resetBy: 'system' },
      ipAddress: '127.0.0.1',
      userAgent: 'system'
    });
  }

  static async getOnboardingAnalytics(): Promise<any> {
    const analytics = await storage.getOnboardingAnalytics();
    
    return {
      totalUsers: analytics.totalUsers,
      usersStartedOnboarding: analytics.usersStartedOnboarding,
      usersCompletedOnboarding: analytics.usersCompletedOnboarding,
      averageCompletionTime: analytics.averageCompletionTime,
      completionRate: analytics.totalUsers > 0 
        ? Math.round((analytics.usersCompletedOnboarding / analytics.totalUsers) * 100)
        : 0,
      mostSkippedSteps: analytics.mostSkippedSteps || [],
      departmentBreakdown: analytics.departmentBreakdown || [],
      roleBreakdown: analytics.roleBreakdown || []
    };
  }

  static getAvailableSteps(): OnboardingStep[] {
    return [...this.ONBOARDING_STEPS];
  }

  static getStepById(stepId: string): OnboardingStep | undefined {
    return this.ONBOARDING_STEPS.find(step => step.id === stepId);
  }
}