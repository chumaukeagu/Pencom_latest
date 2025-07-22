import { db } from "./db";
import { intentPermissions, roles } from "@shared/schema";
import { eq } from "drizzle-orm";

// Sample intent permissions for testing
const samplePermissions = [
  // HR Manager permissions
  { intent: "chat.general", roleId: 1, restrictions: {} },
  { intent: "chat.sensitive", roleId: 1, restrictions: { department_only: true } },
  { intent: "policy.view", roleId: 1, restrictions: {} },
  { intent: "policy.upload", roleId: 1, restrictions: { approval_required: true } },
  { intent: "data.query", roleId: 1, restrictions: { data_masking: true, field_restrictions: ["salary", "ssn"] } },
  { intent: "reports.generate", roleId: 1, restrictions: {} },
  
  // Finance Manager permissions  
  { intent: "chat.general", roleId: 2, restrictions: {} },
  { intent: "chat.sensitive", roleId: 2, restrictions: { department_only: true } },
  { intent: "policy.view", roleId: 2, restrictions: {} },
  { intent: "data.query", roleId: 2, restrictions: { department_filter: true } },
  { intent: "data.export", roleId: 2, restrictions: { audit_log: true } },
  { intent: "reports.generate", roleId: 2, restrictions: {} },
  
  // IT Administrator permissions
  { intent: "chat.general", roleId: 3, restrictions: {} },
  { intent: "chat.sensitive", roleId: 3, restrictions: {} },
  { intent: "policy.view", roleId: 3, restrictions: {} },
  { intent: "policy.upload", roleId: 3, restrictions: {} },
  { intent: "data.query", roleId: 3, restrictions: {} },
  { intent: "data.export", roleId: 3, restrictions: { audit_log: true } },
  { intent: "reports.generate", roleId: 3, restrictions: {} },
  { intent: "admin.system", roleId: 3, restrictions: { audit_log: true, multi_approval: false } },
  { intent: "security.audit", roleId: 3, restrictions: {} },
  
  // Employee (basic user) permissions
  { intent: "chat.general", roleId: 4, restrictions: {} },
  { intent: "policy.view", roleId: 4, restrictions: { department_filter: true } },
  
  // System Administrator permissions (all access)
  { intent: "chat.general", roleId: 5, restrictions: {} },
  { intent: "chat.sensitive", roleId: 5, restrictions: {} },
  { intent: "policy.view", roleId: 5, restrictions: {} },
  { intent: "policy.upload", roleId: 5, restrictions: {} },
  { intent: "data.query", roleId: 5, restrictions: {} },
  { intent: "data.export", roleId: 5, restrictions: { audit_log: true } },
  { intent: "reports.generate", roleId: 5, restrictions: {} },
  { intent: "admin.users", roleId: 5, restrictions: { audit_log: true } },
  { intent: "admin.system", roleId: 5, restrictions: { audit_log: true } },
  { intent: "security.audit", roleId: 5, restrictions: {} }
];

export async function initializeIntentPermissions() {
  try {
    console.log("Initializing intent permissions...");

    // Check if permissions already exist
    const existingPermissions = await db
      .select()
      .from(intentPermissions)
      .limit(1);

    if (existingPermissions.length > 0) {
      console.log("Intent permissions already initialized");
      return;
    }

    // Check if roles exist
    const existingRoles = await db
      .select()
      .from(roles);

    if (existingRoles.length === 0) {
      console.log("No roles found - skipping intent permissions initialization");
      return;
    }

    // Insert sample permissions
    for (const permission of samplePermissions) {
      try {
        await db
          .insert(intentPermissions)
          .values({
            intent: permission.intent,
            roleId: permission.roleId,
            departmentId: null, // Global permissions
            isAllowed: true,
            restrictions: permission.restrictions
          });
      } catch (error) {
        console.warn(`Failed to insert permission for ${permission.intent} - role ${permission.roleId}:`, error);
      }
    }

    console.log(`✓ Initialized ${samplePermissions.length} intent permissions`);

    // Log summary
    const permissionCounts = await db
      .select()
      .from(intentPermissions);
    
    console.log(`✓ Total intent permissions in database: ${permissionCounts.length}`);

  } catch (error) {
    console.error("Error initializing intent permissions:", error);
  }
}