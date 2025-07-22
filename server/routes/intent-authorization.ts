import { Router } from "express";
import { IntentAuthorizationService, IntentValidation, UserContext } from "../services/intent-authorization";
import { storage } from "../storage";

const router = Router();

// Get all available intent definitions
router.get("/intents", (req, res) => {
  try {
    const intents = IntentAuthorizationService.getIntentDefinitions();
    res.json(intents);
  } catch (error) {
    console.error("Failed to get intents:", error);
    res.status(500).json({ message: "Failed to retrieve intent definitions" });
  }
});

// Get specific intent definition
router.get("/intents/:intentId", (req, res) => {
  try {
    const { intentId } = req.params;
    const intent = IntentAuthorizationService.getIntentById(intentId);
    
    if (!intent) {
      return res.status(404).json({ message: "Intent not found" });
    }
    
    res.json(intent);
  } catch (error) {
    console.error("Failed to get intent:", error);
    res.status(500).json({ message: "Failed to retrieve intent" });
  }
});

// Validate an intent for a specific user
router.post("/validate", async (req, res) => {
  try {
    const { intentId, userContext, additionalContext } = req.body;
    
    if (!intentId || !userContext) {
      return res.status(400).json({ message: "Intent ID and user context are required" });
    }
    
    const validation = await IntentAuthorizationService.validateIntent(
      intentId,
      userContext as UserContext,
      additionalContext
    );
    
    // Log the intent usage for audit purposes
    await IntentAuthorizationService.logIntentUsage(
      intentId,
      userContext as UserContext,
      validation,
      additionalContext
    );
    
    res.json(validation);
  } catch (error) {
    console.error("Intent validation error:", error);
    res.status(500).json({ message: "Failed to validate intent" });
  }
});

// Get permissions for a specific role
router.get("/permissions/role/:roleId", async (req, res) => {
  try {
    const roleId = parseInt(req.params.roleId);
    
    if (isNaN(roleId)) {
      return res.status(400).json({ message: "Invalid role ID" });
    }
    
    const permissions = await IntentAuthorizationService.getPermissionsByRole(roleId);
    res.json(permissions);
  } catch (error) {
    console.error("Failed to get role permissions:", error);
    res.status(500).json({ message: "Failed to retrieve role permissions" });
  }
});

// Get permissions for a specific department
router.get("/permissions/department/:departmentId", async (req, res) => {
  try {
    const departmentId = parseInt(req.params.departmentId);
    
    if (isNaN(departmentId)) {
      return res.status(400).json({ message: "Invalid department ID" });
    }
    
    const permissions = await IntentAuthorizationService.getPermissionsByDepartment(departmentId);
    res.json(permissions);
  } catch (error) {
    console.error("Failed to get department permissions:", error);
    res.status(500).json({ message: "Failed to retrieve department permissions" });
  }
});

// Create a new permission
router.post("/permissions", async (req, res) => {
  try {
    const { intentId, roleId, departmentId, restrictions } = req.body;
    
    if (!intentId || !roleId) {
      return res.status(400).json({ message: "Intent ID and role ID are required" });
    }
    
    // Validate that the intent exists
    const intent = IntentAuthorizationService.getIntentById(intentId);
    if (!intent) {
      return res.status(400).json({ message: "Invalid intent ID" });
    }
    
    const permission = await IntentAuthorizationService.createPermission(
      intentId,
      roleId,
      departmentId || null,
      restrictions || {}
    );
    
    res.status(201).json(permission[0]);
  } catch (error) {
    console.error("Failed to create permission:", error);
    res.status(500).json({ message: "Failed to create permission" });
  }
});

// Update an existing permission
router.put("/permissions/:permissionId", async (req, res) => {
  try {
    const permissionId = parseInt(req.params.permissionId);
    const { isAllowed, restrictions } = req.body;
    
    if (isNaN(permissionId)) {
      return res.status(400).json({ message: "Invalid permission ID" });
    }
    
    const updates: any = {};
    if (typeof isAllowed === 'boolean') updates.isAllowed = isAllowed;
    if (restrictions !== undefined) updates.restrictions = restrictions;
    
    const permission = await IntentAuthorizationService.updatePermission(permissionId, updates);
    
    if (permission.length === 0) {
      return res.status(404).json({ message: "Permission not found" });
    }
    
    res.json(permission[0]);
  } catch (error) {
    console.error("Failed to update permission:", error);
    res.status(500).json({ message: "Failed to update permission" });
  }
});

// Revoke a permission
router.delete("/permissions/:permissionId", async (req, res) => {
  try {
    const permissionId = parseInt(req.params.permissionId);
    
    if (isNaN(permissionId)) {
      return res.status(400).json({ message: "Invalid permission ID" });
    }
    
    const permission = await IntentAuthorizationService.revokePermission(permissionId);
    
    if (permission.length === 0) {
      return res.status(404).json({ message: "Permission not found" });
    }
    
    res.json({ message: "Permission revoked successfully" });
  } catch (error) {
    console.error("Failed to revoke permission:", error);
    res.status(500).json({ message: "Failed to revoke permission" });
  }
});

// Batch validate multiple intents
router.post("/validate/batch", async (req, res) => {
  try {
    const { intents, userContext, additionalContext } = req.body;
    
    if (!intents || !Array.isArray(intents) || !userContext) {
      return res.status(400).json({ message: "Intents array and user context are required" });
    }
    
    const validations: Record<string, IntentValidation> = {};
    
    for (const intentId of intents) {
      validations[intentId] = await IntentAuthorizationService.validateIntent(
        intentId,
        userContext as UserContext,
        additionalContext
      );
      
      // Log each intent validation
      await IntentAuthorizationService.logIntentUsage(
        intentId,
        userContext as UserContext,
        validations[intentId],
        additionalContext
      );
    }
    
    res.json(validations);
  } catch (error) {
    console.error("Batch intent validation error:", error);
    res.status(500).json({ message: "Failed to validate intents" });
  }
});

// Get comprehensive authorization status for a user
router.post("/user-authorization-status", async (req, res) => {
  try {
    const { userContext } = req.body;
    
    if (!userContext) {
      return res.status(400).json({ message: "User context is required" });
    }
    
    const allIntents = IntentAuthorizationService.getIntentDefinitions();
    const authorizationStatus: Record<string, IntentValidation> = {};
    
    // Check authorization for all intents
    for (const intent of allIntents) {
      authorizationStatus[intent.id] = await IntentAuthorizationService.validateIntent(
        intent.id,
        userContext as UserContext
      );
    }
    
    // Get role-specific permissions
    const rolePermissions = await IntentAuthorizationService.getPermissionsByRole(userContext.roleId);
    
    res.json({
      userContext,
      authorizationStatus,
      rolePermissions,
      summary: {
        totalIntents: allIntents.length,
        allowedIntents: Object.values(authorizationStatus).filter(v => v.isAllowed).length,
        deniedIntents: Object.values(authorizationStatus).filter(v => !v.isAllowed).length
      }
    });
  } catch (error) {
    console.error("Failed to get user authorization status:", error);
    res.status(500).json({ message: "Failed to retrieve authorization status" });
  }
});

export default router;