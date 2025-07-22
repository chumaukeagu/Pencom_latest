import { useAuth } from "@/hooks/use-auth";

export interface RolePermissions {
  canAccessAdmin: boolean;
  canAccessSecurity: boolean;
  canAccessReports: boolean;
  canAccessIntegration: boolean;
  canAccessWorkflows: boolean;
  canAccessDataIntegration: boolean;
  canAccessIntentAuthorization: boolean;
  canManageUsers: boolean;
  canViewAllConversations: boolean;
  canDeleteDocuments: boolean;
  canAccessExternalSources: boolean;
}

export function useRoleAccess(): RolePermissions & { userRole: string; securityClearance: string } {
  const { user } = useAuth();

  if (!user) {
    return {
      canAccessAdmin: false,
      canAccessSecurity: false,
      canAccessReports: false,
      canAccessIntegration: false,
      canAccessWorkflows: false,
      canAccessDataIntegration: false,
      canAccessIntentAuthorization: false,
      canManageUsers: false,
      canViewAllConversations: false,
      canDeleteDocuments: false,
      canAccessExternalSources: false,
      userRole: "guest",
      securityClearance: "basic"
    };
  }

  const roleId = user.roleId;
  const securityClearance = user.securityClearance;

  // Role definitions:
  // 1 = Administrator
  // 2 = HR Manager 
  // 3 = Finance Manager
  // 4 = Employee
  // 5 = IT Support

  const isAdmin = roleId === 1;
  const isManager = roleId === 2 || roleId === 3;
  const isITSupport = roleId === 5;
  const hasConfidentialAccess = ["confidential", "restricted", "secret", "top_secret"].includes(securityClearance);
  const hasRestrictedAccess = ["restricted", "secret", "top_secret"].includes(securityClearance);
  const hasSecretAccess = ["secret", "top_secret"].includes(securityClearance);

  return {
    // Admin Dashboard - Only Administrators
    canAccessAdmin: isAdmin,
    
    // Security Settings - Admin and users with restricted+ clearance
    canAccessSecurity: isAdmin || hasRestrictedAccess,
    
    // Reports Management - Admin, Managers, and users with confidential+ clearance
    canAccessReports: isAdmin || isManager || hasConfidentialAccess,
    
    // Integration Management - Admin and IT Support
    canAccessIntegration: isAdmin || isITSupport,
    
    // Workflow Management - Admin, Managers, and IT Support
    canAccessWorkflows: isAdmin || isManager || isITSupport,
    
    // Data Integration - Admin and users with restricted+ clearance
    canAccessDataIntegration: isAdmin || hasRestrictedAccess,
    
    // Intent Authorization - Admin and users with secret+ clearance
    canAccessIntentAuthorization: isAdmin || hasSecretAccess,
    
    // User Management - Only Admin
    canManageUsers: isAdmin,
    
    // View All Conversations - Admin and Managers
    canViewAllConversations: isAdmin || isManager,
    
    // Delete Documents - Admin, Managers, and users with confidential+ clearance
    canDeleteDocuments: isAdmin || isManager || hasConfidentialAccess,
    
    // External Sources - Admin, IT Support, and users with confidential+ clearance
    canAccessExternalSources: isAdmin || isITSupport || hasConfidentialAccess,

    userRole: getRoleName(roleId),
    securityClearance: securityClearance
  };
}

function getRoleName(roleId: number): string {
  const roles: Record<number, string> = {
    1: "Administrator",
    2: "HR Manager", 
    3: "Finance Manager",
    4: "Employee",
    5: "IT Support"
  };
  return roles[roleId] || "Employee";
}