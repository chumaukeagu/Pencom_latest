import { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { users, roles, departments, intentPermissions } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import type { UserContext } from "@shared/schema";

export interface AuthenticatedRequest extends Request {
  user: any;
  userContext?: UserContext;
}

// Enhanced authentication middleware with role-based access
export const isAuthenticated = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    // Get user context from database
    const userContext = await getUserContext(user.claims.sub);
    if (!userContext) {
      return res.status(401).json({ message: "User not found" });
    }
    
    req.userContext = userContext;
    return next();
  }

  // Token refresh logic (existing code from original implementation)
  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    // Refresh token logic would go here
    const userContext = await getUserContext(user.claims.sub);
    if (!userContext) {
      return res.status(401).json({ message: "User not found" });
    }
    
    req.userContext = userContext;
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};

// Get user context with department, role, and permissions
export async function getUserContext(userId: string): Promise<UserContext | null> {
  try {
    const [userRecord] = await db
      .select({
        userId: users.id,
        departmentId: users.departmentId,
        roleId: users.roleId,
        securityClearance: users.securityClearance,
        isActive: users.isActive,
        permissions: roles.permissions,
        departmentName: departments.name,
        roleName: roles.name,
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, userId))
      .limit(1);

    if (!userRecord || !userRecord.isActive) {
      return null;
    }

    return {
      userId: userRecord.userId,
      departmentId: userRecord.departmentId || 0,
      roleId: userRecord.roleId || 0,
      securityClearance: userRecord.securityClearance || "basic",
      permissions: (userRecord.permissions as string[]) || [],
    };
  } catch (error) {
    console.error("Error getting user context:", error);
    return null;
  }
}

// Role-based authorization middleware
export const requireRole = (requiredRoles: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userContext = req.userContext;
    if (!userContext) {
      return res.status(403).json({ message: "Access denied - no user context" });
    }

    try {
      const [userRole] = await db
        .select({ name: roles.name })
        .from(roles)
        .where(eq(roles.id, userContext.roleId))
        .limit(1);

      if (!userRole || !requiredRoles.includes(userRole.name)) {
        return res.status(403).json({ message: "Access denied - insufficient role" });
      }

      next();
    } catch (error) {
      console.error("Error checking role:", error);
      res.status(500).json({ message: "Authorization error" });
    }
  };
};

// Department-based authorization middleware
export const requireDepartment = (requiredDepartments: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userContext = req.userContext;
    if (!userContext) {
      return res.status(403).json({ message: "Access denied - no user context" });
    }

    try {
      const [userDepartment] = await db
        .select({ name: departments.name })
        .from(departments)
        .where(eq(departments.id, userContext.departmentId))
        .limit(1);

      if (!userDepartment || !requiredDepartments.includes(userDepartment.name)) {
        return res.status(403).json({ message: "Access denied - wrong department" });
      }

      next();
    } catch (error) {
      console.error("Error checking department:", error);
      res.status(500).json({ message: "Authorization error" });
    }
  };
};

// Intent-level authorization middleware
export const requireIntentPermission = (intent: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userContext = req.userContext;
    if (!userContext) {
      return res.status(403).json({ message: "Access denied - no user context" });
    }

    try {
      const [permission] = await db
        .select()
        .from(intentPermissions)
        .where(
          and(
            eq(intentPermissions.intent, intent),
            eq(intentPermissions.roleId, userContext.roleId),
            eq(intentPermissions.isAllowed, true)
          )
        )
        .limit(1);

      if (!permission) {
        return res.status(403).json({ 
          message: `Access denied - insufficient permissions for ${intent}` 
        });
      }

      next();
    } catch (error) {
      console.error("Error checking intent permission:", error);
      res.status(500).json({ message: "Authorization error" });
    }
  };
};

// Security clearance check middleware
export const requireSecurityClearance = (requiredClearance: string) => {
  const clearanceLevels = {
    "basic": 1,
    "confidential": 2,
    "secret": 3,
    "top-secret": 4
  };

  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userContext = req.userContext;
    if (!userContext) {
      return res.status(403).json({ message: "Access denied - no user context" });
    }

    const userLevel = clearanceLevels[userContext.securityClearance as keyof typeof clearanceLevels] || 0;
    const requiredLevel = clearanceLevels[requiredClearance as keyof typeof clearanceLevels] || 0;

    if (userLevel < requiredLevel) {
      return res.status(403).json({ 
        message: `Access denied - insufficient security clearance` 
      });
    }

    next();
  };
};

// Permission check utility
export function hasPermission(userContext: UserContext, permission: string): boolean {
  return userContext.permissions.includes(permission);
}

// Department access check utility
export function hasDepartmentAccess(userContext: UserContext, departmentId: number): boolean {
  return userContext.departmentId === departmentId || hasPermission(userContext, "cross-department-access");
}