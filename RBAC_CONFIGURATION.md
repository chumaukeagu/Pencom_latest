# PenCom Enterprise Assistant - RBAC Configuration Guide

## Overview
The PenCom Enterprise Assistant uses a comprehensive Role-Based Access Control (RBAC) system with fine-grained permissions, audit logging, and session management.

## Key RBAC Files

### 1. Main Configuration: `server/init-rbac.ts`
This file initializes the entire RBAC system including:

**Permissions** (37 total):
- **System**: `view_dashboard`, `manage_system`
- **User Management**: `view_users`, `create_user`, `update_user`, `delete_user`, `manage_user_roles`
- **Role Management**: `view_roles`, `create_role`, `update_role`, `delete_role`, `manage_permissions`
- **Data**: `view_conversations`, `create_conversation`, `view_policies`, `create_policy`, etc.
- **Database Integration**: `view_database_sources`, `create_database_source`, `test_database_connection`
- **External Sources**: `view_external_sources`, `create_external_source`
- **Security**: `view_audit_logs`, `view_security_events`, `manage_security`
- **Analytics**: `view_analytics`, `create_report`, `manage_dashboards`
- **Department**: `view_department_data`, `manage_department`

**Default Roles** (5 total):
1. **Administrator** - Full system access, all permissions
2. **Manager** - Departmental management, data access, limited user management
3. **HR Staff** - HR-specific permissions, user data access
4. **Finance Staff** - Finance-specific permissions, report generation
5. **IT Support** - Technical permissions, system maintenance

### 2. Authentication Service: `server/services/auth.ts`
Contains core authentication functionality:
- JWT token management
- Password hashing (bcrypt with salt rounds: 12)
- Session management (24-hour duration)
- Permission checking middleware
- Audit logging for security events

### 3. Database Schema: `shared/schema.ts`
Defines RBAC database structure:
```typescript
// Core RBAC tables
permissions, roles, rolePermissions, userRoles, auditLogs, userSessions

// User and department tables
users, departments

// Onboarding and preferences
onboardingProgress, userPreferences
```

## User Accounts & Credentials

All users have the default password: `@Sn123456.`

**Admin Account:**
- Email: `admin@pencom.gov.ng`
- Password: `@Sn123456.`
- Role: Administrator
- Full system access

**Department Accounts:**
- `finance.manager@pencom.gov.ng` (Manager role)
- `hr.manager@pencom.gov.ng` (Manager role)
- `operations.manager@pencom.gov.ng` (Manager role)
- `finance.analyst@pencom.gov.ng` (Finance Staff role)
- `hr.clerk@pencom.gov.ng` (HR Staff role)
- `it.support@pencom.gov.ng` (IT Support role)
- `legal.advisor@pencom.gov.ng` (Manager role)
- `compliance@pencom.gov.ng` (Manager role)
- `pension.officer@pencom.gov.ng` (HR Staff role)

## How to Configure RBAC

### 1. Add New Permissions
Edit `server/init-rbac.ts` and add to the `defaultPermissions` array:
```typescript
{
  name: "new_permission_name",
  description: "Description of what this permission allows",
  category: "category_name", // system, user, data, security, analytics, department
  resource: "resource_name", // what resource this affects
  action: "action_name" // read, create, update, delete, manage
}
```

### 2. Create New Roles
Add to the `defaultRoles` array in `server/init-rbac.ts`:
```typescript
{
  name: "New Role Name",
  description: "Role description",
  canAccessAllDepartments: false,
  canManageUsers: false,
  canManageRoles: false,
  canViewAuditLogs: false,
  securityClearance: "low" // low, medium, high
}
```

### 3. Assign Permissions to Roles
In the role assignment section, add permission mappings:
```typescript
case 'new_role_name':
  const newRolePermissions = createdPermissions.filter(p => 
    // Define which permissions this role should have
    p.category === 'data' || p.name.includes('specific_permission')
  );
  
  for (const permission of newRolePermissions) {
    await storage.assignPermissionToRole({
      roleId: role.id,
      permissionId: permission.id
    });
  }
  break;
```

### 4. Protect Routes with Permissions
Use middleware in your routes:
```typescript
// Require authentication
app.get('/api/protected-route', requireAuth, async (req: AuthenticatedRequest, res) => {
  // Route logic
});

// Require specific permission
app.get('/api/admin-route', requireAuth, requirePermission('manage_system'), async (req, res) => {
  // Admin-only logic
});
```

### 5. Check Permissions in Frontend
Use the role-restricted component:
```typescript
<RoleRestrictedRoute 
  requiredPermission="permission_name"
  fallbackTitle="Access Required"
  fallbackDescription="This feature requires specific permissions."
>
  <ProtectedComponent />
</RoleRestrictedRoute>
```

## Current Authentication Status

The system is fully configured with:
- ✅ 37 permissions across 5 categories
- ✅ 5 default roles with appropriate permission assignments
- ✅ 10 user accounts with role assignments
- ✅ JWT-based authentication with 24-hour sessions
- ✅ Comprehensive audit logging
- ✅ Password hashing with bcrypt (salt rounds: 12)
- ✅ RBAC middleware for route protection
- ✅ Frontend role-based component access control

## Testing Authentication

### Login Test:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@pencom.gov.ng", "password": "@Sn123456."}'
```

### Access Protected Route:
```bash
# Use the token from login response
curl -X GET http://localhost:5000/api/onboarding/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Security Features

1. **Password Security**: Bcrypt hashing with 12 salt rounds
2. **Session Management**: JWT tokens with 24-hour expiration
3. **Audit Logging**: All authentication and permission events logged
4. **Permission Validation**: Fine-grained access control at API and UI levels
5. **Role Hierarchy**: Clear separation between Admin, Manager, and Staff roles
6. **Department Isolation**: Users can only access their department data (unless admin)

## Troubleshooting

**Authentication Issues:**
1. Check if user exists in database
2. Verify password matches default (`@Sn123456.`)
3. Ensure JWT token is properly included in requests
4. Check server logs for detailed error messages

**Permission Issues:**
1. Verify user has correct role assigned
2. Check if role has required permissions
3. Review route middleware configuration
4. Check audit logs for permission denials

For additional support, check the server logs or contact system administrators.