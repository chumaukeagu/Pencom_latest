import { db } from "../db";
import { intentPermissions, roles, users, departments } from "@shared/schema";
import { eq, and, or, isNull, inArray } from "drizzle-orm";

export interface UserContext {
  userId: string;
  roleId: number;
  departmentId: number;
  securityClearance: string;
  permissions: string[];
}

export interface IntentValidation {
  isAllowed: boolean;
  restrictions?: any;
  reason?: string;
  requiredRole?: string;
  requiredClearance?: string;
}

export interface IntentDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  requiredClearance: string;
  restrictionTypes: string[];
  examples: string[];
}

export class IntentAuthorizationService {
  // Core intent definitions with their security requirements
  private static readonly INTENT_DEFINITIONS: IntentDefinition[] = [
    {
      id: "chat.general",
      name: "General Chat",
      description: "Basic conversation with AI assistant",
      category: "Communication",
      requiredClearance: "basic",
      restrictionTypes: [],
      examples: ["General questions", "Policy clarification", "Basic help"]
    },
    {
      id: "chat.sensitive",
      name: "Sensitive Information Chat",
      description: "Discuss sensitive or confidential information",
      category: "Communication",
      requiredClearance: "confidential",
      restrictionTypes: ["department_only", "data_masking"],
      examples: ["Employee records", "Financial data", "Personal information"]
    },
    {
      id: "policy.view",
      name: "View Policies",
      description: "Access and read policy documents",
      category: "Document Access",
      requiredClearance: "basic",
      restrictionTypes: ["department_filter"],
      examples: ["View HR policies", "Read guidelines", "Access procedures"]
    },
    {
      id: "policy.upload",
      name: "Upload Policies",
      description: "Upload new policy documents",
      category: "Document Management",
      requiredClearance: "restricted",
      restrictionTypes: ["department_only", "approval_required"],
      examples: ["Add new policy", "Update procedures", "Create guidelines"]
    },
    {
      id: "data.query",
      name: "Database Query",
      description: "Query enterprise databases",
      category: "Data Access",
      requiredClearance: "confidential",
      restrictionTypes: ["data_masking", "field_restrictions", "department_filter"],
      examples: ["Employee data lookup", "Financial reports", "Performance metrics"]
    },
    {
      id: "data.export",
      name: "Data Export",
      description: "Export data from the system",
      category: "Data Management",
      requiredClearance: "restricted",
      restrictionTypes: ["approval_required", "audit_log", "data_masking"],
      examples: ["Generate reports", "Download datasets", "Export analytics"]
    },
    {
      id: "reports.generate",
      name: "Generate Reports",
      description: "Create system and analytics reports",
      category: "Reporting",
      requiredClearance: "confidential",
      restrictionTypes: ["department_filter", "data_masking"],
      examples: ["User activity reports", "System performance", "Compliance reports"]
    },
    {
      id: "admin.users",
      name: "User Management",
      description: "Manage user accounts and permissions",
      category: "Administration",
      requiredClearance: "secret",
      restrictionTypes: ["department_only", "audit_log", "approval_required"],
      examples: ["Create users", "Modify permissions", "Deactivate accounts"]
    },
    {
      id: "admin.system",
      name: "System Administration",
      description: "System-level configuration and management",
      category: "Administration",
      requiredClearance: "top_secret",
      restrictionTypes: ["audit_log", "multi_approval"],
      examples: ["System settings", "Database maintenance", "Security configuration"]
    },
    {
      id: "security.audit",
      name: "Security Audit",
      description: "Access audit logs and security information",
      category: "Security",
      requiredClearance: "secret",
      restrictionTypes: ["audit_log", "department_filter"],
      examples: ["View access logs", "Security incidents", "Compliance checks"]
    }
  ];

  static getIntentDefinitions(): IntentDefinition[] {
    return this.INTENT_DEFINITIONS;
  }

  static getIntentById(intentId: string): IntentDefinition | undefined {
    return this.INTENT_DEFINITIONS.find(intent => intent.id === intentId);
  }

  static async validateIntent(
    intentId: string, 
    userContext: UserContext,
    additionalContext?: any
  ): Promise<IntentValidation> {
    try {
      // Get intent definition
      const intentDef = this.getIntentById(intentId);
      if (!intentDef) {
        return {
          isAllowed: false,
          reason: `Unknown intent: ${intentId}`
        };
      }

      // Check basic security clearance
      if (!this.hasRequiredClearance(userContext.securityClearance, intentDef.requiredClearance)) {
        return {
          isAllowed: false,
          reason: `Insufficient security clearance. Required: ${intentDef.requiredClearance}`,
          requiredClearance: intentDef.requiredClearance
        };
      }

      // Check specific intent permissions in database
      const permission = await db
        .select()
        .from(intentPermissions)
        .where(
          and(
            eq(intentPermissions.intent, intentId),
            eq(intentPermissions.roleId, userContext.roleId),
            eq(intentPermissions.isAllowed, true)
          )
        )
        .limit(1);

      // If no specific permission found, check if it's a basic intent
      if (permission.length === 0 && intentDef.requiredClearance !== "basic") {
        return {
          isAllowed: false,
          reason: `No explicit permission for intent: ${intentId}`,
          requiredRole: "Authorized role required"
        };
      }

      // Apply restrictions if permission exists
      const restrictions = permission.length > 0 ? permission[0].restrictions : {};

      // Validate additional context-specific restrictions
      const contextValidation = await this.validateContextRestrictions(
        intentId,
        userContext,
        restrictions,
        additionalContext
      );

      if (!contextValidation.isAllowed) {
        return contextValidation;
      }

      return {
        isAllowed: true,
        restrictions: restrictions
      };

    } catch (error) {
      console.error("Intent validation error:", error);
      return {
        isAllowed: false,
        reason: "Authorization service error"
      };
    }
  }

  private static hasRequiredClearance(userClearance: string, requiredClearance: string): boolean {
    const clearanceLevels = ["basic", "confidential", "restricted", "secret", "top_secret"];
    const userLevel = clearanceLevels.indexOf(userClearance);
    const requiredLevel = clearanceLevels.indexOf(requiredClearance);
    return userLevel >= requiredLevel;
  }

  private static async validateContextRestrictions(
    intentId: string,
    userContext: UserContext,
    restrictions: any,
    additionalContext?: any
  ): Promise<IntentValidation> {
    // Department-only restriction
    if (restrictions?.department_only) {
      if (additionalContext?.departmentId && additionalContext.departmentId !== userContext.departmentId) {
        return {
          isAllowed: false,
          reason: "Access restricted to your department only"
        };
      }
    }

    // Data field restrictions
    if (restrictions?.restricted_fields && additionalContext?.requestedFields) {
      const restrictedFields = restrictions.restricted_fields;
      const hasRestrictedField = additionalContext.requestedFields.some((field: string) =>
        restrictedFields.includes(field)
      );
      
      if (hasRestrictedField) {
        return {
          isAllowed: false,
          reason: "Access to requested fields is restricted"
        };
      }
    }

    // Time-based restrictions
    if (restrictions?.time_restrictions) {
      const now = new Date();
      const currentHour = now.getHours();
      const allowedHours = restrictions.time_restrictions.allowed_hours;
      
      if (allowedHours && !allowedHours.includes(currentHour)) {
        return {
          isAllowed: false,
          reason: `Access restricted to allowed hours: ${allowedHours.join(', ')}`
        };
      }
    }

    // IP-based restrictions (if implemented)
    if (restrictions?.ip_restrictions && additionalContext?.clientIP) {
      const allowedIPs = restrictions.ip_restrictions.allowed_ips;
      if (allowedIPs && !allowedIPs.includes(additionalContext.clientIP)) {
        return {
          isAllowed: false,
          reason: "Access restricted from your IP address"
        };
      }
    }

    return { isAllowed: true };
  }

  static async createPermission(
    intentId: string,
    roleId: number,
    departmentId: number | null,
    restrictions: any = {}
  ) {
    return await db
      .insert(intentPermissions)
      .values({
        intent: intentId,
        roleId,
        departmentId,
        isAllowed: true,
        restrictions
      })
      .returning();
  }

  static async updatePermission(
    permissionId: number,
    updates: {
      isAllowed?: boolean;
      restrictions?: any;
    }
  ) {
    return await db
      .update(intentPermissions)
      .set(updates)
      .where(eq(intentPermissions.id, permissionId))
      .returning();
  }

  static async revokePermission(permissionId: number) {
    return await db
      .update(intentPermissions)
      .set({ isAllowed: false })
      .where(eq(intentPermissions.id, permissionId))
      .returning();
  }

  static async getPermissionsByRole(roleId: number) {
    return await db
      .select({
        id: intentPermissions.id,
        intent: intentPermissions.intent,
        isAllowed: intentPermissions.isAllowed,
        restrictions: intentPermissions.restrictions,
        departmentId: intentPermissions.departmentId
      })
      .from(intentPermissions)
      .where(eq(intentPermissions.roleId, roleId))
      .orderBy(intentPermissions.intent);
  }

  static async getPermissionsByDepartment(departmentId: number) {
    return await db
      .select({
        id: intentPermissions.id,
        intent: intentPermissions.intent,
        roleId: intentPermissions.roleId,
        isAllowed: intentPermissions.isAllowed,
        restrictions: intentPermissions.restrictions,
        roleName: roles.name
      })
      .from(intentPermissions)
      .leftJoin(roles, eq(intentPermissions.roleId, roles.id))
      .where(
        or(
          eq(intentPermissions.departmentId, departmentId),
          isNull(intentPermissions.departmentId)
        )
      )
      .orderBy(intentPermissions.intent);
  }

  // Audit logging for intent usage
  static async logIntentUsage(
    intentId: string,
    userContext: UserContext,
    result: IntentValidation,
    additionalData?: any
  ) {
    // This could be expanded to write to an audit log table
    console.log(`Intent ${intentId} used by user ${userContext.userId}: ${result.isAllowed ? 'ALLOWED' : 'DENIED'}`, {
      userContext,
      result,
      timestamp: new Date(),
      additionalData
    });
  }
}