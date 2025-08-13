# PenCom Enterprise Assistant - Authentication Guide

## RBAC Configuration Summary

Your PenCom Enterprise Assistant RBAC system is fully configured and operational:

### ✅ **RBAC Configuration Files:**

1. **`/server/init-rbac.ts`** - Main RBAC initialization
   - 37+ permissions across 5 categories (system, user, data, security, analytics)
   - 5 default roles (Administrator, Manager, HR Staff, Finance Staff, IT Support)
   - Automatic permission assignment to roles

2. **`/server/services/auth.ts`** - Authentication service
   - JWT token management (24-hour expiration)
   - Password hashing with bcrypt (12 salt rounds)
   - Session management with database persistence

3. **`/shared/schema.ts`** - Database schema
   - Complete RBAC tables: permissions, roles, rolePermissions, userRoles
   - Session management: userSessions with proper schema
   - Audit logging: auditLogs for security events

### ✅ **Authentication Status:**

**Login Working:** ✅
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@pencom.gov.ng", "password": "@Sn123456."}'
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "admin-001",
    "email": "admin@pencom.gov.ng",
    "firstName": "Sarah",
    "lastName": "Adebayo",
    "departmentId": 3,
    "roleId": 1,
    "securityClearance": "top_secret"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "sessionToken": "86d592bd4598ec6de888ae1037d44d9..."
}
```

### ✅ **Available User Accounts:**

All accounts use password: `@Sn123456.`

| Email | Name | Role | Department |
|-------|------|------|------------|
| admin@pencom.gov.ng | Sarah Adebayo | Administrator | Management |
| finance.manager@pencom.gov.ng | Fatima Okafor | Manager | Finance |
| hr.manager@pencom.gov.ng | Ibrahim Musa | Manager | HR |
| operations.manager@pencom.gov.ng | Emeka Nwankwo | Manager | Operations |
| finance.analyst@pencom.gov.ng | Kemi Adeleke | Finance Staff | Finance |
| hr.clerk@pencom.gov.ng | Amina Bello | HR Staff | HR |
| it.support@pencom.gov.ng | Chidi Okwu | IT Support | IT |
| legal.advisor@pencom.gov.ng | Aisha Garba | Manager | Legal |
| compliance@pencom.gov.ng | Grace Eze | Manager | Compliance |
| pension.officer@pencom.gov.ng | Tunde Afolabi | HR Staff | HR |

### ✅ **Accessing Protected Endpoints:**

For endpoints requiring authentication, include both headers:

```bash
curl -X GET http://localhost:5000/api/protected-endpoint \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "x-session-token: <SESSION_TOKEN>"
```

### ✅ **Role Permissions Summary:**

**Administrator:**
- All 37+ permissions
- Full system access
- User and role management
- Security and audit access

**Managers:**
- Department data access
- User management (limited)
- Analytics and reporting
- Team management

**Department Staff:**
- Role-specific permissions
- Department data access
- Basic system features

### ✅ **Database Tables Created:**

1. `permissions` - System permissions
2. `roles` - User roles
3. `role_permissions` - Role-permission mapping
4. `user_roles` - User-role assignments
5. `user_sessions` - Session management
6. `audit_logs` - Security audit trail
7. `onboarding_progress` - User onboarding tracking
8. `user_preferences` - User preferences and settings
9. `onboarding_tasks` - Available onboarding tasks

### ✅ **Frontend RBAC Integration:**

The frontend includes:
- Role-restricted routing components
- Permission-based UI access control
- Authentication state management
- Onboarding progress tracking

### ✅ **Security Features:**

1. **JWT Authentication:** 24-hour token expiration
2. **Session Management:** Database-persisted sessions
3. **Password Security:** Bcrypt with 12 salt rounds
4. **Audit Logging:** All authentication events logged
5. **Permission Validation:** Fine-grained access control
6. **Role Hierarchy:** Clear admin/manager/staff separation

### 🔧 **Onboarding System Status:**

**Database:** ✅ All onboarding tables created
**API Endpoints:** ✅ Full REST API for onboarding management
**Frontend:** ✅ Interactive onboarding interface
**Role-Based Steps:** ✅ 17 personalized onboarding steps
**Progress Tracking:** ✅ Real-time progress monitoring

The comprehensive RBAC and onboarding system is fully operational and ready for use!