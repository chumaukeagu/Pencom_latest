import { storage } from "./storage";
import { db } from "./db";
import { permissions, roles, rolePermissions, users, departments } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function initializeRBAC() {
  try {
    console.log("Initializing RBAC system...");

    // Check if permissions already exist
    const existingPermissions = await storage.getPermissions();
    if (existingPermissions.length > 0) {
      console.log("✓ RBAC permissions already initialized");
      return;
    }

    console.log("Setting up default permissions and roles...");

    // Define default permissions
    const defaultPermissions = [
      // System permissions
      { name: "view_dashboard", description: "View system dashboard", category: "system", resource: "dashboard", action: "read" },
      { name: "manage_system", description: "Manage system settings", category: "system", resource: "system", action: "manage" },
      
      // User management permissions
      { name: "view_users", description: "View user list", category: "user", resource: "users", action: "read" },
      { name: "create_user", description: "Create new users", category: "user", resource: "users", action: "create" },
      { name: "update_user", description: "Update user information", category: "user", resource: "users", action: "update" },
      { name: "delete_user", description: "Delete users", category: "user", resource: "users", action: "delete" },
      { name: "manage_user_roles", description: "Assign roles to users", category: "user", resource: "user_roles", action: "manage" },
      
      // Role management permissions
      { name: "view_roles", description: "View roles", category: "user", resource: "roles", action: "read" },
      { name: "create_role", description: "Create new roles", category: "user", resource: "roles", action: "create" },
      { name: "update_role", description: "Update role settings", category: "user", resource: "roles", action: "update" },
      { name: "delete_role", description: "Delete roles", category: "user", resource: "roles", action: "delete" },
      { name: "manage_permissions", description: "Assign permissions to roles", category: "user", resource: "permissions", action: "manage" },
      
      // Data permissions
      { name: "view_conversations", description: "View conversations", category: "data", resource: "conversations", action: "read" },
      { name: "create_conversation", description: "Create conversations", category: "data", resource: "conversations", action: "create" },
      { name: "update_conversation", description: "Update conversations", category: "data", resource: "conversations", action: "update" },
      { name: "delete_conversation", description: "Delete conversations", category: "data", resource: "conversations", action: "delete" },
      
      { name: "view_policies", description: "View policy documents", category: "data", resource: "policies", action: "read" },
      { name: "create_policy", description: "Upload new policies", category: "data", resource: "policies", action: "create" },
      { name: "update_policy", description: "Update policy documents", category: "data", resource: "policies", action: "update" },
      { name: "delete_policy", description: "Delete policy documents", category: "data", resource: "policies", action: "delete" },
      
      // Database integration permissions
      { name: "view_database_sources", description: "View database sources", category: "data", resource: "database_sources", action: "read" },
      { name: "create_database_source", description: "Add new database sources", category: "data", resource: "database_sources", action: "create" },
      { name: "update_database_source", description: "Update database sources", category: "data", resource: "database_sources", action: "update" },
      { name: "delete_database_source", description: "Delete database sources", category: "data", resource: "database_sources", action: "delete" },
      { name: "test_database_connection", description: "Test database connections", category: "data", resource: "database_sources", action: "test" },
      
      // External sources permissions
      { name: "view_external_sources", description: "View external data sources", category: "data", resource: "external_sources", action: "read" },
      { name: "create_external_source", description: "Add external data sources", category: "data", resource: "external_sources", action: "create" },
      { name: "update_external_source", description: "Update external sources", category: "data", resource: "external_sources", action: "update" },
      { name: "delete_external_source", description: "Delete external sources", category: "data", resource: "external_sources", action: "delete" },
      
      // Audit and security permissions
      { name: "view_audit_logs", description: "View system audit logs", category: "security", resource: "audit_logs", action: "read" },
      { name: "view_security_events", description: "View security events", category: "security", resource: "security_events", action: "read" },
      { name: "manage_security", description: "Manage security settings", category: "security", resource: "security", action: "manage" },
      
      // Analytics permissions
      { name: "view_analytics", description: "View system analytics", category: "analytics", resource: "analytics", action: "read" },
      { name: "create_report", description: "Create custom reports", category: "analytics", resource: "reports", action: "create" },
      { name: "manage_dashboards", description: "Manage analytics dashboards", category: "analytics", resource: "dashboards", action: "manage" },
      
      // Department-specific permissions
      { name: "view_department_data", description: "View department-specific data", category: "department", resource: "department_data", action: "read" },
      { name: "manage_department", description: "Manage department settings", category: "department", resource: "department", action: "manage" },
    ];

    // Create permissions
    console.log("Creating default permissions...");
    const createdPermissions = [];
    for (const permission of defaultPermissions) {
      const created = await storage.createPermission(permission);
      createdPermissions.push(created);
    }
    console.log(`✓ Created ${createdPermissions.length} permissions`);

    // Update existing roles with enhanced RBAC capabilities
    console.log("Updating existing roles with RBAC capabilities...");
    
    // Get existing roles
    const existingRoles = await storage.getRoles();
    
    for (const role of existingRoles) {
      let updates: any = {};
      
      switch (role.name.toLowerCase()) {
        case 'administrator':
        case 'admin':
          updates = {
            canAccessAllDepartments: true,
            canManageUsers: true,
            canManageRoles: true,
            canViewAuditLogs: true,
            securityClearance: 'high'
          };
          
          // Assign all permissions to admin
          for (const permission of createdPermissions) {
            try {
              await storage.assignPermissionToRole({
                roleId: role.id,
                permissionId: permission.id
              });
            } catch (error) {
              // Ignore duplicate key errors
              console.warn(`Permission ${permission.name} already assigned to ${role.name}`);
            }
          }
          break;
          
        case 'manager':
        case 'finance.manager':
        case 'hr.manager':
        case 'operations.manager':
          updates = {
            canAccessAllDepartments: false,
            canManageUsers: true,
            canManageRoles: false,
            canViewAuditLogs: true,
            securityClearance: 'medium'
          };
          
          // Assign management permissions
          const managerPermissions = createdPermissions.filter(p => 
            p.category === 'data' || 
            p.category === 'department' ||
            p.category === 'analytics' ||
            (p.category === 'user' && !p.name.includes('delete') && !p.name.includes('manage_permissions'))
          );
          
          for (const permission of managerPermissions) {
            try {
              await storage.assignPermissionToRole({
                roleId: role.id,
                permissionId: permission.id
              });
            } catch (error) {
              console.warn(`Permission ${permission.name} already assigned to ${role.name}`);
            }
          }
          break;
          
        case 'analyst':
        case 'finance.analyst':
        case 'pension.officer':
        case 'compliance':
          updates = {
            canAccessAllDepartments: false,
            canManageUsers: false,
            canManageRoles: false,
            canViewAuditLogs: false,
            securityClearance: 'medium'
          };
          
          // Assign read/create permissions for data
          const analystPermissions = createdPermissions.filter(p => 
            (p.category === 'data' && (p.action === 'read' || p.action === 'create')) ||
            (p.category === 'analytics' && p.action === 'read') ||
            p.name === 'view_dashboard'
          );
          
          for (const permission of analystPermissions) {
            try {
              await storage.assignPermissionToRole({
                roleId: role.id,
                permissionId: permission.id
              });
            } catch (error) {
              console.warn(`Permission ${permission.name} already assigned to ${role.name}`);
            }
          }
          break;
          
        default:
          updates = {
            canAccessAllDepartments: false,
            canManageUsers: false,
            canManageRoles: false,
            canViewAuditLogs: false,
            securityClearance: 'basic'
          };
          
          // Assign basic permissions
          const basicPermissions = createdPermissions.filter(p => 
            p.name === 'view_dashboard' ||
            p.name === 'view_conversations' ||
            p.name === 'create_conversation' ||
            p.name === 'view_policies'
          );
          
          for (const permission of basicPermissions) {
            try {
              await storage.assignPermissionToRole({
                roleId: role.id,
                permissionId: permission.id
              });
            } catch (error) {
              console.warn(`Permission ${permission.name} already assigned to ${role.name}`);
            }
          }
          break;
      }
      
      // Update role with enhanced capabilities
      await storage.updateRole(role.id, updates);
      console.log(`✓ Updated role: ${role.name}`);
    }

    console.log("✓ RBAC system initialized successfully");
    console.log(`✓ Created ${createdPermissions.length} permissions`);
    console.log(`✓ Updated ${existingRoles.length} roles`);

    // Show role summary
    console.log("\n=== RBAC ROLE SUMMARY ===");
    for (const role of existingRoles) {
      const permissions = await storage.getPermissionsByRole(role.id);
      console.log(`${role.name}: ${permissions.length} permissions assigned`);
    }
    console.log("=======================\n");

  } catch (error) {
    console.error("Error initializing RBAC:", error);
  }
}