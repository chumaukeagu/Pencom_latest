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
  canUploadDocuments: boolean;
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
      canUploadDocuments: false,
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
    // Admin Dashboard - ADMIN ONLY
    canAccessAdmin: isAdmin,
    
    // Security Settings - ADMIN ONLY (Critical system security)
    canAccessSecurity: isAdmin,
    
    // Reports Management - Admin and Managers only (sensitive data access)
    canAccessReports: isAdmin || isManager,
    
    // Integration Management - ADMIN ONLY (System integrations are critical)
    canAccessIntegration: isAdmin,
    
    // Workflow Management - Admin and Managers only
    canAccessWorkflows: isAdmin || isManager,
    
    // Data Integration - ADMIN ONLY (Database access is highly sensitive)
    canAccessDataIntegration: isAdmin,
    
    // Intent Authorization - ADMIN ONLY (Core security feature)
    canAccessIntentAuthorization: isAdmin,
    
    // User Management - ADMIN ONLY
    canManageUsers: isAdmin,
    
    // View All Conversations - Admin and Managers
    canViewAllConversations: isAdmin || isManager,
    
    // Delete Documents - Admin and Managers only
    canDeleteDocuments: isAdmin || isManager,
    
    // Upload Documents - Admin and Managers only (within their department)
    canUploadDocuments: isAdmin || isManager,
    
    // External Sources - ADMIN ONLY (External access is high risk)
    canAccessExternalSources: isAdmin,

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