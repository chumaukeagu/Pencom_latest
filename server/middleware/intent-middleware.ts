import { Request, Response, NextFunction } from "express";
import { IntentAuthorizationService, UserContext } from "../services/intent-authorization";
import { getUserContext } from "../services/auth";

// Extended request type to include intent validation
export interface IntentRequest extends Request {
  userContext?: UserContext;
  intentValidation?: any;
}

// Middleware to validate specific intents
export function requireIntent(intentId: string) {
  return async (req: IntentRequest, res: Response, next: NextFunction) => {
    try {
      // Get or create user context
      let userContext: UserContext;
      
      if (req.userContext) {
        userContext = req.userContext;
      } else {
        try {
          userContext = await getUserContext((req as any).user?.id || "guest");
        } catch (error) {
          // Fallback for guest users
          userContext = {
            userId: "guest",
            roleId: 4, // Basic user role
            departmentId: 1, // General department
            securityClearance: "basic",
            permissions: ["basic-access"]
          };
        }
      }

      // Validate the intent
      const validation = await IntentAuthorizationService.validateIntent(
        intentId,
        userContext,
        {
          clientIP: req.ip,
          userAgent: req.get('User-Agent'),
          endpoint: req.path,
          method: req.method,
          timestamp: new Date()
        }
      );

      // Log the intent validation for audit
      await IntentAuthorizationService.logIntentUsage(
        intentId,
        userContext,
        validation,
        {
          endpoint: req.path,
          method: req.method,
          clientIP: req.ip
        }
      );

      if (!validation.isAllowed) {
        return res.status(403).json({
          message: "Access denied",
          reason: validation.reason,
          requiredClearance: validation.requiredClearance,
          requiredRole: validation.requiredRole,
          intentId
        });
      }

      // Store validation result for potential use in route handlers
      req.userContext = userContext;
      req.intentValidation = validation;
      
      next();
    } catch (error) {
      console.error("Intent validation middleware error:", error);
      res.status(500).json({
        message: "Authorization service error",
        intentId
      });
    }
  };
}

// Middleware to validate multiple intents (user must have access to at least one)
export function requireAnyIntent(intentIds: string[]) {
  return async (req: IntentRequest, res: Response, next: NextFunction) => {
    try {
      // Get or create user context
      let userContext: UserContext;
      
      if (req.userContext) {
        userContext = req.userContext;
      } else {
        try {
          userContext = await getUserContext((req as any).user?.id || "guest");
        } catch (error) {
          userContext = {
            userId: "guest",
            roleId: 4,
            departmentId: 1,
            securityClearance: "basic",
            permissions: ["basic-access"]
          };
        }
      }

      // Check if user has access to any of the intents
      let hasAccess = false;
      const validationResults: any[] = [];

      for (const intentId of intentIds) {
        const validation = await IntentAuthorizationService.validateIntent(
          intentId,
          userContext,
          {
            clientIP: req.ip,
            userAgent: req.get('User-Agent'),
            endpoint: req.path,
            method: req.method
          }
        );

        validationResults.push({ intentId, validation });
        
        if (validation.isAllowed) {
          hasAccess = true;
          req.intentValidation = validation;
          break;
        }
      }

      if (!hasAccess) {
        return res.status(403).json({
          message: "Access denied - insufficient permissions",
          requiredIntents: intentIds,
          validationResults: validationResults.map(r => ({
            intentId: r.intentId,
            reason: r.validation.reason
          }))
        });
      }

      req.userContext = userContext;
      next();
    } catch (error) {
      console.error("Multi-intent validation middleware error:", error);
      res.status(500).json({
        message: "Authorization service error",
        intents: intentIds
      });
    }
  };
}

// Middleware to check intent without blocking (for optional authorization)
export function checkIntent(intentId: string) {
  return async (req: IntentRequest, res: Response, next: NextFunction) => {
    try {
      let userContext: UserContext;
      
      if (req.userContext) {
        userContext = req.userContext;
      } else {
        try {
          userContext = await getUserContext((req as any).user?.id || "guest");
        } catch (error) {
          userContext = {
            userId: "guest",
            roleId: 4,
            departmentId: 1,
            securityClearance: "basic",
            permissions: ["basic-access"]
          };
        }
      }

      const validation = await IntentAuthorizationService.validateIntent(
        intentId,
        userContext
      );

      // Always continue, but store validation result
      req.userContext = userContext;
      req.intentValidation = validation;
      
      next();
    } catch (error) {
      console.error("Intent check middleware error:", error);
      // Continue even if validation fails
      next();
    }
  };
}