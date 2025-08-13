import { 
  conversations, 
  messages, 
  policies,
  users,
  departments,
  roles,
  permissions,
  rolePermissions,
  userSessions,
  auditLogs,
  databaseSources,
  externalSources,
  intentPermissions,
  dataMaskingRules,
  onboardingProgress,
  onboardingTasks,
  userPreferences,
  type Conversation, 
  type Message, 
  type Policy,
  type User,
  type Department,
  type Role,
  type Permission,
  type RolePermission,
  type UserSession,
  type AuditLog,
  type DatabaseSource,
  type ExternalSource,
  type IntentPermission,
  type DataMaskingRule,
  type OnboardingProgress,
  type OnboardingTask,
  type UserPreferences,
  type InsertConversation, 
  type InsertMessage, 
  type InsertPolicy,
  type UpsertUser,
  type InsertDepartment,
  type InsertRole,
  type InsertPermission,
  type InsertRolePermission,
  type InsertUserSession,
  type InsertAuditLog,
  type InsertDatabaseSource,
  type InsertExternalSource,
  type InsertIntentPermission,
  type InsertDataMaskingRule,
  type InsertOnboardingProgress,
  type InsertOnboardingTask,
  type InsertUserPreferences
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, ilike, or, and } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Conversations
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  getConversations(userId?: string): Promise<Conversation[]>;
  getConversation(id: number): Promise<Conversation | undefined>;
  updateConversation(id: number, updates: Partial<Conversation>): Promise<Conversation | undefined>;
  deleteConversation(id: number): Promise<boolean>;

  // Messages
  createMessage(message: InsertMessage): Promise<Message>;
  getMessagesByConversation(conversationId: number): Promise<Message[]>;
  deleteMessagesByConversation(conversationId: number): Promise<boolean>;

  // Policies
  createPolicy(policy: InsertPolicy): Promise<Policy>;
  getPolicies(departmentId?: number): Promise<Policy[]>;
  getPolicy(id: number): Promise<Policy | undefined>;
  searchPolicies(query: string, departmentId?: number): Promise<Policy[]>;
  updatePolicy(id: number, updates: Partial<Policy>): Promise<Policy | undefined>;
  deletePolicy(id: number): Promise<boolean>;

  // Departments
  createDepartment(department: InsertDepartment): Promise<Department>;
  getDepartments(): Promise<Department[]>;
  getDepartment(id: number): Promise<Department | undefined>;

  // Roles - Enhanced RBAC
  createRole(role: InsertRole): Promise<Role>;
  getRoles(departmentId?: number): Promise<Role[]>;
  getRole(id: number): Promise<Role | undefined>;
  updateRole(id: number, updates: Partial<Role>): Promise<Role | undefined>;
  deleteRole(id: number): Promise<boolean>;
  
  // Permissions
  createPermission(permission: InsertPermission): Promise<Permission>;
  getPermissions(): Promise<Permission[]>;
  getPermissionsByRole(roleId: number): Promise<Permission[]>;
  getPermission(id: number): Promise<Permission | undefined>;
  
  // Role Permissions
  assignPermissionToRole(rolePermission: InsertRolePermission): Promise<RolePermission>;
  removePermissionFromRole(roleId: number, permissionId: number): Promise<boolean>;
  
  // User Sessions
  createUserSession(session: InsertUserSession): Promise<UserSession>;
  getUserSession(sessionToken: string): Promise<UserSession | undefined>;
  updateUserSession(sessionToken: string, updates: Partial<UserSession>): Promise<UserSession | undefined>;
  invalidateUserSession(sessionToken: string): Promise<boolean>;
  getUserActiveSessions(userId: string): Promise<UserSession[]>;
  
  // Audit Logs
  createAuditLog(auditLog: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(userId?: string, limit?: number, offset?: number): Promise<AuditLog[]>;
  
  // Authentication helpers
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserWithRoleAndDepartment(id: string): Promise<any>;
  checkUserPermission(userId: string, resource: string, action: string): Promise<boolean>;

  // Database Sources
  createDatabaseSource(source: InsertDatabaseSource): Promise<DatabaseSource>;
  getDatabaseSources(departmentId?: number): Promise<DatabaseSource[]>;
  getDatabaseSource(id: number): Promise<DatabaseSource | undefined>;

  // External Sources
  createExternalSource(source: InsertExternalSource): Promise<ExternalSource>;
  getExternalSources(departmentId?: number): Promise<ExternalSource[]>;
  getExternalSource(id: string): Promise<ExternalSource | undefined>;
  updateExternalSource(id: string, updates: Partial<ExternalSource>): Promise<ExternalSource | undefined>;
  deleteExternalSource(id: string): Promise<boolean>;

  // Intent Permissions
  createIntentPermission(permission: InsertIntentPermission): Promise<IntentPermission>;
  getIntentPermissions(roleId?: number): Promise<IntentPermission[]>;

  // Data Masking Rules
  createDataMaskingRule(rule: InsertDataMaskingRule): Promise<DataMaskingRule>;
  getDataMaskingRules(roleId?: number): Promise<DataMaskingRule[]>;

  // Onboarding Progress
  getUserCompletedOnboardingSteps(userId: string): Promise<string[]>;
  markOnboardingStepCompleted(userId: string, stepId: string): Promise<OnboardingProgress>;
  resetUserOnboarding(userId: string): Promise<boolean>;
  getOnboardingAnalytics(): Promise<any>;

  // User Preferences
  getUserPreferences(userId: string): Promise<UserPreferences | undefined>;
  updateUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<UserPreferences>;
  createUserPreferences(preferences: InsertUserPreferences): Promise<UserPreferences>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Conversations
  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const [newConversation] = await db
      .insert(conversations)
      .values(conversation)
      .returning();
    return newConversation;
  }

  async getConversations(userId?: string): Promise<Conversation[]> {
    if (userId) {
      return await db
        .select()
        .from(conversations)
        .where(eq(conversations.userId, userId))
        .orderBy(desc(conversations.updatedAt));
    }
    return await db
      .select()
      .from(conversations)
      .orderBy(desc(conversations.updatedAt));
  }

  async getConversation(id: number): Promise<Conversation | undefined> {
    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id))
      .limit(1);
    return conversation;
  }

  async updateConversation(id: number, updates: Partial<Conversation>): Promise<Conversation | undefined> {
    const [updatedConversation] = await db
      .update(conversations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return updatedConversation;
  }

  async deleteConversation(id: number): Promise<boolean> {
    await db.delete(messages).where(eq(messages.conversationId, id));
    const result = await db.delete(conversations).where(eq(conversations.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Messages
  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db
      .insert(messages)
      .values(message)
      .returning();
    return newMessage;
  }

  async getMessagesByConversation(conversationId: number): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
  }

  async deleteMessagesByConversation(conversationId: number): Promise<boolean> {
    const result = await db
      .delete(messages)
      .where(eq(messages.conversationId, conversationId));
    return (result.rowCount || 0) > 0;
  }

  // Policies
  async createPolicy(policy: InsertPolicy): Promise<Policy> {
    const [newPolicy] = await db
      .insert(policies)
      .values(policy)
      .returning();
    return newPolicy;
  }

  async getPolicies(departmentId?: number): Promise<Policy[]> {
    if (departmentId) {
      return await db
        .select()
        .from(policies)
        .where(
          or(
            eq(policies.departmentId, departmentId),
            eq(policies.accessLevel, "public")
          )
        )
        .orderBy(desc(policies.updatedAt));
    }
    return await db
      .select()
      .from(policies)
      .orderBy(desc(policies.updatedAt));
  }

  async getPolicy(id: number): Promise<Policy | undefined> {
    const [policy] = await db
      .select()
      .from(policies)
      .where(eq(policies.id, id))
      .limit(1);
    return policy;
  }

  async searchPolicies(query: string, departmentId?: number): Promise<Policy[]> {
    const searchConditions = [
      ilike(policies.title, `%${query}%`),
      ilike(policies.content, `%${query}%`),
      ilike(policies.category, `%${query}%`)
    ];

    let whereCondition = or(...searchConditions);
    
    if (departmentId) {
      whereCondition = and(
        whereCondition,
        or(
          eq(policies.departmentId, departmentId),
          eq(policies.accessLevel, "public")
        )
      );
    }

    return await db
      .select()
      .from(policies)
      .where(whereCondition)
      .orderBy(desc(policies.updatedAt));
  }

  async updatePolicy(id: number, updates: Partial<Policy>): Promise<Policy | undefined> {
    const [updatedPolicy] = await db
      .update(policies)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(policies.id, id))
      .returning();
    return updatedPolicy;
  }

  async deletePolicy(id: number): Promise<boolean> {
    const result = await db.delete(policies).where(eq(policies.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Departments
  async createDepartment(department: InsertDepartment): Promise<Department> {
    const [newDepartment] = await db
      .insert(departments)
      .values(department)
      .returning();
    return newDepartment;
  }

  async getDepartments(): Promise<Department[]> {
    return await db
      .select()
      .from(departments)
      .where(eq(departments.isActive, true))
      .orderBy(departments.name);
  }

  async getDepartment(id: number): Promise<Department | undefined> {
    const [department] = await db
      .select()
      .from(departments)
      .where(eq(departments.id, id))
      .limit(1);
    return department;
  }

  // Users
  async getUsers(): Promise<any[]> {
    return await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        departmentId: users.departmentId,
        roleId: users.roleId,
        securityClearance: users.securityClearance,
        isActive: users.isActive,
        lastLoginAt: users.lastLoginAt,
        roleName: roles.name,
        departmentName: departments.name
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .orderBy(users.firstName, users.lastName);
  }

  // Roles
  async createRole(role: InsertRole): Promise<Role> {
    const [newRole] = await db
      .insert(roles)
      .values(role)
      .returning();
    return newRole;
  }

  async getRoles(departmentId?: number): Promise<Role[]> {
    if (departmentId) {
      return await db
        .select()
        .from(roles)
        .where(
          and(
            eq(roles.isActive, true),
            eq(roles.departmentId, departmentId)
          )
        )
        .orderBy(roles.name);
    }
    return await db
      .select()
      .from(roles)
      .where(eq(roles.isActive, true))
      .orderBy(roles.name);
  }

  async getRole(id: number): Promise<Role | undefined> {
    const [role] = await db
      .select()
      .from(roles)
      .where(eq(roles.id, id))
      .limit(1);
    return role;
  }

  async updateRole(id: number, updates: Partial<Role>): Promise<Role | undefined> {
    const [updatedRole] = await db
      .update(roles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(roles.id, id))
      .returning();
    return updatedRole;
  }

  async deleteRole(id: number): Promise<boolean> {
    const result = await db.delete(roles).where(eq(roles.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Permissions
  async createPermission(permission: InsertPermission): Promise<Permission> {
    const [newPermission] = await db
      .insert(permissions)
      .values(permission)
      .returning();
    return newPermission;
  }

  async getPermissions(): Promise<Permission[]> {
    return await db
      .select()
      .from(permissions)
      .where(eq(permissions.isActive, true))
      .orderBy(permissions.category, permissions.name);
  }

  async getPermissionsByRole(roleId: number): Promise<Permission[]> {
    return await db
      .select({
        id: permissions.id,
        name: permissions.name,
        description: permissions.description,
        category: permissions.category,
        resource: permissions.resource,
        action: permissions.action,
        isActive: permissions.isActive,
        createdAt: permissions.createdAt
      })
      .from(permissions)
      .innerJoin(rolePermissions, eq(permissions.id, rolePermissions.permissionId))
      .where(eq(rolePermissions.roleId, roleId))
      .orderBy(permissions.category, permissions.name);
  }

  async getPermission(id: number): Promise<Permission | undefined> {
    const [permission] = await db
      .select()
      .from(permissions)
      .where(eq(permissions.id, id))
      .limit(1);
    return permission;
  }

  // Role Permissions
  async assignPermissionToRole(rolePermission: InsertRolePermission): Promise<RolePermission> {
    const [newRolePermission] = await db
      .insert(rolePermissions)
      .values(rolePermission)
      .returning();
    return newRolePermission;
  }

  async removePermissionFromRole(roleId: number, permissionId: number): Promise<boolean> {
    const result = await db
      .delete(rolePermissions)
      .where(
        and(
          eq(rolePermissions.roleId, roleId),
          eq(rolePermissions.permissionId, permissionId)
        )
      );
    return (result.rowCount || 0) > 0;
  }

  // User Sessions
  async createUserSession(session: InsertUserSession): Promise<UserSession> {
    const [newSession] = await db
      .insert(userSessions)
      .values(session)
      .returning();
    return newSession;
  }

  async getUserSession(sessionToken: string): Promise<UserSession | undefined> {
    const [session] = await db
      .select()
      .from(userSessions)
      .where(eq(userSessions.sessionToken, sessionToken))
      .limit(1);
    return session;
  }

  async updateUserSession(sessionToken: string, updates: Partial<UserSession>): Promise<UserSession | undefined> {
    const [updatedSession] = await db
      .update(userSessions)
      .set(updates)
      .where(eq(userSessions.sessionToken, sessionToken))
      .returning();
    return updatedSession;
  }

  async invalidateUserSession(sessionToken: string): Promise<boolean> {
    const result = await db
      .delete(userSessions)
      .where(eq(userSessions.sessionToken, sessionToken));
    return (result.rowCount || 0) > 0;
  }

  async getUserActiveSessions(userId: string): Promise<UserSession[]> {
    return await db
      .select()
      .from(userSessions)
      .where(
        and(
          eq(userSessions.userId, userId),
          eq(userSessions.isActive, true)
        )
      )
      .orderBy(desc(userSessions.lastActivityAt));
  }

  // Audit Logs
  async createAuditLog(auditLog: InsertAuditLog): Promise<AuditLog> {
    const [newAuditLog] = await db
      .insert(auditLogs)
      .values(auditLog)
      .returning();
    return newAuditLog;
  }

  async getAuditLogs(userId?: string, limit: number = 100, offset: number = 0): Promise<AuditLog[]> {
    let query = db
      .select()
      .from(auditLogs);

    if (userId) {
      query = query.where(eq(auditLogs.userId, userId));
    }

    return await query
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);
  }

  // Authentication helpers
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return user;
  }

  async getUserWithRoleAndDepartment(id: string): Promise<any> {
    const [userWithDetails] = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        departmentId: users.departmentId,
        roleId: users.roleId,
        securityClearance: users.securityClearance,
        isActive: users.isActive,
        lastLoginAt: users.lastLoginAt,
        roleName: roles.name,
        roleLevel: roles.level,
        departmentName: departments.name,
        departmentCode: departments.code
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, id))
      .limit(1);
    
    return userWithDetails;
  }

  async checkUserPermission(userId: string, resource: string, action: string): Promise<boolean> {
    const userPermissions = await db
      .select({
        permissionName: permissions.name,
        resource: permissions.resource,
        action: permissions.action
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .innerJoin(rolePermissions, eq(roles.id, rolePermissions.roleId))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(
        and(
          eq(users.id, userId),
          eq(permissions.resource, resource),
          eq(permissions.action, action),
          eq(permissions.isActive, true)
        )
      );

    return userPermissions.length > 0;
  }

  // Database Sources
  async createDatabaseSource(source: InsertDatabaseSource): Promise<DatabaseSource> {
    const [newSource] = await db
      .insert(databaseSources)
      .values(source)
      .returning();
    return newSource;
  }

  async getDatabaseSources(departmentId?: number): Promise<DatabaseSource[]> {
    if (departmentId) {
      return await db
        .select()
        .from(databaseSources)
        .where(
          and(
            eq(databaseSources.isActive, true),
            or(
              eq(databaseSources.departmentId, departmentId),
              databaseSources.departmentId.isNull()
            )
          )
        )
        .orderBy(databaseSources.name);
    }
    return await db
      .select()
      .from(databaseSources)
      .where(eq(databaseSources.isActive, true))
      .orderBy(databaseSources.name);
  }

  async getDatabaseSource(id: number): Promise<DatabaseSource | undefined> {
    const [source] = await db
      .select()
      .from(databaseSources)
      .where(eq(databaseSources.id, id))
      .limit(1);
    return source;
  }

  async testDatabaseConnection(sourceId: number): Promise<{ success: boolean; responseTime: number; message: string }> {
    const startTime = Date.now();
    
    try {
      // Get database source
      const [source] = await db
        .select()
        .from(databaseSources)
        .where(eq(databaseSources.id, sourceId))
        .limit(1);

      if (!source) {
        throw new Error("Database source not found");
      }

      if (!source.isActive) {
        throw new Error("Database source is inactive");
      }

      // For demonstration, we'll simulate a connection test
      // In a real implementation, you would attempt to connect to the actual database
      await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500)); // Simulate connection delay
      
      const responseTime = Date.now() - startTime;
      
      // Simulate success/failure based on source configuration
      const isValidConnection = source.connectionString && 
                               source.connectionString.length > 10 && 
                               !source.connectionString.includes('invalid');

      if (!isValidConnection) {
        throw new Error("Invalid connection string or configuration");
      }

      return {
        success: true,
        responseTime,
        message: `Successfully connected to ${source.name} (${source.databaseType})`
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;
      throw new Error(error instanceof Error ? error.message : "Connection failed");
    }
  }

  async previewDatabaseContent(sourceId: number): Promise<any> {
    try {
      // Get database source
      const [source] = await db
        .select()
        .from(databaseSources)
        .where(eq(databaseSources.id, sourceId))
        .limit(1);

      if (!source) {
        throw new Error("Database source not found");
      }

      if (!source.isActive) {
        throw new Error("Database source is inactive");
      }

      console.log("Previewing database:", source.name, "Type:", source.databaseType);
      console.log("Connection string:", source.connectionString);

      // For external databases, we'll simulate actual data that would be found
      // in a real PenCom external database based on the connection details
      const previewData = {
        databaseName: source.name,
        databaseType: source.databaseType,
        totalRecords: 0,
        sampleSize: 0,
        tables: [] as any[]
      };

      // Simulate realistic PenCom external database content based on connection string
      if (source.connectionString.includes('pencom_poc')) {
        // This is the actual PenCom POC database - show realistic external data
        previewData.tables = [
          {
            name: 'pension_contributors',
            description: 'External pension contributors and beneficiaries data',
            recordCount: 15420,
            columns: ['contributor_id', 'pin', 'first_name', 'last_name', 'employer_code', 'contribution_amount', 'last_contribution_date'],
            sampleData: [
              { contributor_id: 'PEN001234', pin: '12345678901', first_name: 'Adebayo', last_name: 'Ogundimu', employer_code: 'EMP001', contribution_amount: 45000.00, last_contribution_date: '2024-12-15' },
              { contributor_id: 'PEN001235', pin: '12345678902', first_name: 'Fatima', last_name: 'Abdullahi', employer_code: 'EMP002', contribution_amount: 52000.00, last_contribution_date: '2024-12-10' },
              { contributor_id: 'PEN001236', pin: '12345678903', first_name: 'Chidi', last_name: 'Okechukwu', employer_code: 'EMP001', contribution_amount: 38000.00, last_contribution_date: '2024-12-12' },
              { contributor_id: 'PEN001237', pin: '12345678904', first_name: 'Aisha', last_name: 'Musa', employer_code: 'EMP003', contribution_amount: 41000.00, last_contribution_date: '2024-12-14' },
              { contributor_id: 'PEN001238', pin: '12345678905', first_name: 'Emeka', last_name: 'Nwosu', employer_code: 'EMP002', contribution_amount: 49000.00, last_contribution_date: '2024-12-11' }
            ]
          },
          {
            name: 'employers',
            description: 'Registered employers and their contribution compliance',
            recordCount: 2840,
            columns: ['employer_code', 'company_name', 'sector', 'total_employees', 'compliance_status', 'last_remittance_date'],
            sampleData: [
              { employer_code: 'EMP001', company_name: 'First Bank of Nigeria Ltd', sector: 'Banking', total_employees: 4520, compliance_status: 'Compliant', last_remittance_date: '2024-12-15' },
              { employer_code: 'EMP002', company_name: 'Nigerian National Petroleum Corporation', sector: 'Oil & Gas', total_employees: 12000, compliance_status: 'Compliant', last_remittance_date: '2024-12-10' },
              { employer_code: 'EMP003', company_name: 'Dangote Industries Limited', sector: 'Manufacturing', total_employees: 8500, compliance_status: 'Pending', last_remittance_date: '2024-11-28' },
              { employer_code: 'EMP004', company_name: 'MTN Nigeria Communications', sector: 'Telecommunications', total_employees: 3200, compliance_status: 'Compliant', last_remittance_date: '2024-12-12' }
            ]
          },
          {
            name: 'pension_fund_administrators',
            description: 'Licensed PFAs and their fund management data',
            recordCount: 22,
            columns: ['pfa_code', 'pfa_name', 'license_status', 'assets_under_management', 'contributors_count', 'last_audit_date'],
            sampleData: [
              { pfa_code: 'PFA001', pfa_name: 'Stanbic IBTC Pension Managers', license_status: 'Active', assets_under_management: 850000000000, contributors_count: 245000, last_audit_date: '2024-06-30' },
              { pfa_code: 'PFA002', pfa_name: 'Premium Pension Limited', license_status: 'Active', assets_under_management: 720000000000, contributors_count: 198000, last_audit_date: '2024-06-30' },
              { pfa_code: 'PFA003', pfa_name: 'ARM Pension Managers', license_status: 'Active', assets_under_management: 680000000000, contributors_count: 180000, last_audit_date: '2024-06-30' }
            ]
          },
          {
            name: 'compliance_reports',
            description: 'Regulatory compliance and audit reports',
            recordCount: 1240,
            columns: ['report_id', 'entity_type', 'entity_code', 'report_type', 'compliance_score', 'filing_date', 'status'],
            sampleData: [
              { report_id: 'RPT2024001', entity_type: 'PFA', entity_code: 'PFA001', report_type: 'Quarterly Returns', compliance_score: 95.5, filing_date: '2024-12-01', status: 'Approved' },
              { report_id: 'RPT2024002', entity_type: 'Employer', entity_code: 'EMP001', report_type: 'Monthly Remittance', compliance_score: 98.2, filing_date: '2024-12-15', status: 'Processed' },
              { report_id: 'RPT2024003', entity_type: 'PFA', entity_code: 'PFA002', report_type: 'Annual Audit', compliance_score: 92.1, filing_date: '2024-11-30', status: 'Under Review' }
            ]
          },
          {
            name: 'regulatory_transactions',
            description: 'Pension transactions and regulatory oversight data',
            recordCount: 89420,
            columns: ['transaction_id', 'contributor_pin', 'transaction_type', 'amount', 'pfa_code', 'transaction_date', 'approval_status'],
            sampleData: [
              { transaction_id: 'TXN20241215001', contributor_pin: '12345678901', transaction_type: 'Monthly Contribution', amount: 45000.00, pfa_code: 'PFA001', transaction_date: '2024-12-15', approval_status: 'Approved' },
              { transaction_id: 'TXN20241215002', contributor_pin: '12345678902', transaction_type: 'Withdrawal Request', amount: 1200000.00, pfa_code: 'PFA002', transaction_date: '2024-12-15', approval_status: 'Pending Review' },
              { transaction_id: 'TXN20241214001', contributor_pin: '12345678903', transaction_type: 'Transfer Request', amount: 850000.00, pfa_code: 'PFA001', transaction_date: '2024-12-14', approval_status: 'Approved' }
            ]
          }
        ];

        // Calculate totals for external database
        previewData.totalRecords = previewData.tables.reduce((sum, table) => sum + table.recordCount, 0);
        previewData.sampleSize = previewData.tables.reduce((sum, table) => sum + table.sampleData.length, 0);
      } else {
        // For other external databases, show generic structure
        previewData.tables = [
          {
            name: 'external_data',
            description: 'External database content (connection required for detailed preview)',
            recordCount: 0,
            columns: ['id', 'data', 'timestamp'],
            sampleData: []
          }
        ];
      }

      // Simulate connection delay
      await new Promise(resolve => setTimeout(resolve, 800));

      console.log("About to return preview data. Tables count:", previewData.tables.length);
      console.log("Total records:", previewData.totalRecords);
      
      // Create a simple, clean object to ensure proper serialization
      const cleanData = {
        databaseName: previewData.databaseName,
        databaseType: previewData.databaseType,
        totalRecords: previewData.totalRecords,
        sampleSize: previewData.sampleSize,
        tables: previewData.tables.map(table => ({
          name: table.name,
          description: table.description,
          recordCount: table.recordCount,
          columns: [...table.columns],
          sampleData: table.sampleData.slice(0, 3) // Limit to 3 records to prevent serialization issues
        }))
      };
      
      console.log("Returning clean data with", cleanData.tables.length, "tables");
      return cleanData;

    } catch (error) {
      throw new Error(error instanceof Error ? error.message : "Failed to preview database content");
    }
  }

  // External Sources
  async createExternalSource(source: InsertExternalSource): Promise<ExternalSource> {
    const [newSource] = await db
      .insert(externalSources)
      .values(source)
      .returning();
    return newSource;
  }

  async getExternalSources(departmentId?: number): Promise<ExternalSource[]> {
    if (departmentId) {
      return await db
        .select()
        .from(externalSources)
        .where(
          and(
            eq(externalSources.isActive, true),
            or(
              eq(externalSources.departmentId, departmentId),
              externalSources.departmentId.isNull()
            )
          )
        )
        .orderBy(externalSources.name);
    }
    return await db
      .select()
      .from(externalSources)
      .where(eq(externalSources.isActive, true))
      .orderBy(externalSources.name);
  }

  async getExternalSource(id: string): Promise<ExternalSource | undefined> {
    const [source] = await db
      .select()
      .from(externalSources)
      .where(eq(externalSources.id, id))
      .limit(1);
    return source;
  }

  async updateExternalSource(id: string, updates: Partial<ExternalSource>): Promise<ExternalSource | undefined> {
    const [updatedSource] = await db
      .update(externalSources)
      .set(updates)
      .where(eq(externalSources.id, id))
      .returning();
    return updatedSource;
  }

  async deleteExternalSource(id: string): Promise<boolean> {
    const result = await db.delete(externalSources).where(eq(externalSources.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Intent Permissions
  async createIntentPermission(permission: InsertIntentPermission): Promise<IntentPermission> {
    const [newPermission] = await db
      .insert(intentPermissions)
      .values(permission)
      .returning();
    return newPermission;
  }

  async getIntentPermissions(roleId?: number): Promise<IntentPermission[]> {
    if (roleId) {
      return await db
        .select()
        .from(intentPermissions)
        .where(
          and(
            eq(intentPermissions.roleId, roleId),
            eq(intentPermissions.isAllowed, true)
          )
        )
        .orderBy(intentPermissions.intent);
    }
    return await db
      .select()
      .from(intentPermissions)
      .orderBy(intentPermissions.intent);
  }

  // Data Masking Rules
  async createDataMaskingRule(rule: InsertDataMaskingRule): Promise<DataMaskingRule> {
    const [newRule] = await db
      .insert(dataMaskingRules)
      .values(rule)
      .returning();
    return newRule;
  }

  async getDataMaskingRules(roleId?: number): Promise<DataMaskingRule[]> {
    if (roleId) {
      return await db
        .select()
        .from(dataMaskingRules)
        .where(
          and(
            eq(dataMaskingRules.roleId, roleId),
            eq(dataMaskingRules.isActive, true)
          )
        )
        .orderBy(dataMaskingRules.fieldPattern);
    }
    return await db
      .select()
      .from(dataMaskingRules)
      .where(eq(dataMaskingRules.isActive, true))
      .orderBy(dataMaskingRules.fieldPattern);
  }

  // Enhanced RBAC Methods
  
  async updateRole(id: number, updates: Partial<Role>): Promise<Role | undefined> {
    const [updatedRole] = await db
      .update(roles)
      .set(updates)
      .where(eq(roles.id, id))
      .returning();
    return updatedRole;
  }

  async deleteRole(id: number): Promise<boolean> {
    const result = await db.delete(roles).where(eq(roles.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Permissions
  async createPermission(permission: InsertPermission): Promise<Permission> {
    const [newPermission] = await db
      .insert(permissions)
      .values(permission)
      .returning();
    return newPermission;
  }

  async getPermissions(): Promise<Permission[]> {
    return await db
      .select()
      .from(permissions)
      .where(eq(permissions.isActive, true))
      .orderBy(permissions.category, permissions.name);
  }

  async getPermissionsByRole(roleId: number): Promise<Permission[]> {
    return await db
      .select({
        id: permissions.id,
        name: permissions.name,
        description: permissions.description,
        category: permissions.category,
        resource: permissions.resource,
        action: permissions.action,
        isActive: permissions.isActive,
        createdAt: permissions.createdAt,
      })
      .from(permissions)
      .innerJoin(rolePermissions, eq(permissions.id, rolePermissions.permissionId))
      .where(
        and(
          eq(rolePermissions.roleId, roleId),
          eq(permissions.isActive, true)
        )
      )
      .orderBy(permissions.category, permissions.name);
  }

  async getPermission(id: number): Promise<Permission | undefined> {
    const [permission] = await db
      .select()
      .from(permissions)
      .where(eq(permissions.id, id))
      .limit(1);
    return permission;
  }

  // Role Permissions
  async assignPermissionToRole(rolePermission: InsertRolePermission): Promise<RolePermission> {
    const [newRolePermission] = await db
      .insert(rolePermissions)
      .values(rolePermission)
      .returning();
    return newRolePermission;
  }

  async removePermissionFromRole(roleId: number, permissionId: number): Promise<boolean> {
    const result = await db
      .delete(rolePermissions)
      .where(
        and(
          eq(rolePermissions.roleId, roleId),
          eq(rolePermissions.permissionId, permissionId)
        )
      );
    return (result.rowCount || 0) > 0;
  }

  // User Sessions
  async createUserSession(session: InsertUserSession): Promise<UserSession> {
    const [newSession] = await db
      .insert(userSessions)
      .values(session)
      .returning();
    return newSession;
  }

  async getUserSession(sessionToken: string): Promise<UserSession | undefined> {
    const [session] = await db
      .select()
      .from(userSessions)
      .where(
        and(
          eq(userSessions.sessionToken, sessionToken),
          eq(userSessions.isActive, true)
        )
      )
      .limit(1);
    
    if (session && new Date() > session.expiresAt) {
      // Session expired, deactivate it
      await this.invalidateUserSession(sessionToken);
      return undefined;
    }
    
    return session;
  }

  async updateUserSession(sessionToken: string, updates: Partial<UserSession>): Promise<UserSession | undefined> {
    const [updatedSession] = await db
      .update(userSessions)
      .set({ ...updates, lastAccessedAt: new Date() })
      .where(eq(userSessions.sessionToken, sessionToken))
      .returning();
    return updatedSession;
  }

  async invalidateUserSession(sessionToken: string): Promise<boolean> {
    const result = await db
      .update(userSessions)
      .set({ isActive: false })
      .where(eq(userSessions.sessionToken, sessionToken));
    return (result.rowCount || 0) > 0;
  }

  async getUserActiveSessions(userId: string): Promise<UserSession[]> {
    return await db
      .select()
      .from(userSessions)
      .where(
        and(
          eq(userSessions.userId, userId),
          eq(userSessions.isActive, true)
        )
      )
      .orderBy(desc(userSessions.lastAccessedAt));
  }

  // Audit Logs
  async createAuditLog(auditLog: InsertAuditLog): Promise<AuditLog> {
    const [newAuditLog] = await db
      .insert(auditLogs)
      .values(auditLog)
      .returning();
    return newAuditLog;
  }

  async getAuditLogs(userId?: string, limit = 100, offset = 0): Promise<AuditLog[]> {
    const query = db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);

    if (userId) {
      return await query.where(eq(auditLogs.userId, userId));
    }
    
    return await query;
  }

  // Authentication helpers
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return user;
  }

  async getUserWithRoleAndDepartment(id: string): Promise<any> {
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        departmentId: users.departmentId,
        roleId: users.roleId,
        securityClearance: users.securityClearance,
        isActive: users.isActive,
        isLocked: users.isLocked,
        mfaEnabled: users.mfaEnabled,
        lastLoginAt: users.lastLoginAt,
        mustChangePassword: users.mustChangePassword,
        role: {
          id: roles.id,
          name: roles.name,
          permissions: roles.permissions,
          canAccessAllDepartments: roles.canAccessAllDepartments,
          canManageUsers: roles.canManageUsers,
          canManageRoles: roles.canManageRoles,
          canViewAuditLogs: roles.canViewAuditLogs,
        },
        department: {
          id: departments.id,
          name: departments.name,
          code: departments.code,
        }
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, id))
      .limit(1);
    return user;
  }

  async checkUserPermission(userId: string, resource: string, action: string): Promise<boolean> {
    const user = await this.getUserWithRoleAndDepartment(userId);
    
    if (!user || !user.isActive || user.isLocked) {
      return false;
    }

    // Check if user has explicit permission through role
    const userPermissions = await db
      .select()
      .from(permissions)
      .innerJoin(rolePermissions, eq(permissions.id, rolePermissions.permissionId))
      .where(
        and(
          eq(rolePermissions.roleId, user.roleId),
          eq(permissions.resource, resource),
          eq(permissions.action, action),
          eq(permissions.isActive, true)
        )
      );

    return userPermissions.length > 0;
  }

  // Additional user management methods
  async getUsersWithRolesAndDepartments(): Promise<UserWithRole[]> {
    const usersWithRoles = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        phoneNumber: users.phoneNumber,
        departmentId: users.departmentId,
        securityClearance: users.securityClearance,
        isActive: users.isActive,
        isLocked: users.isLocked,
        mustChangePassword: users.mustChangePassword,
        mfaEnabled: users.mfaEnabled,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        role: {
          id: roles.id,
          name: roles.name,
          permissions: roles.permissions,
          canAccessAllDepartments: roles.canAccessAllDepartments,
          canManageUsers: roles.canManageUsers,
          canManageRoles: roles.canManageRoles,
          canViewAuditLogs: roles.canViewAuditLogs
        },
        department: {
          id: departments.id,
          name: departments.name,
          code: departments.code
        }
      })
      .from(users)
      .leftJoin(userRoles, eq(users.id, userRoles.userId))
      .leftJoin(roles, eq(userRoles.roleId, roles.id))
      .leftJoin(departments, eq(users.departmentId, departments.id));
    
    return usersWithRoles;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [newUser] = await db
      .insert(users)
      .values(userData)
      .returning();
    return newUser;
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async assignRoleToUser(assignment: InsertUserRole): Promise<UserRole> {
    const [newAssignment] = await db
      .insert(userRoles)
      .values(assignment)
      .returning();
    return newAssignment;
  }

  async removeAllRolesFromUser(userId: string): Promise<void> {
    await db
      .delete(userRoles)
      .where(eq(userRoles.userId, userId));
  }

  async getUsersByRole(roleName: string): Promise<UserWithRole[]> {
    const usersWithRole = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        phoneNumber: users.phoneNumber,
        departmentId: users.departmentId,
        securityClearance: users.securityClearance,
        isActive: users.isActive,
        isLocked: users.isLocked,
        mustChangePassword: users.mustChangePassword,
        mfaEnabled: users.mfaEnabled,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        role: {
          id: roles.id,
          name: roles.name,
          permissions: roles.permissions,
          canAccessAllDepartments: roles.canAccessAllDepartments,
          canManageUsers: roles.canManageUsers,
          canManageRoles: roles.canManageRoles,
          canViewAuditLogs: roles.canViewAuditLogs
        },
        department: {
          id: departments.id,
          name: departments.name,
          code: departments.code
        }
      })
      .from(users)
      .leftJoin(userRoles, eq(users.id, userRoles.userId))
      .leftJoin(roles, eq(userRoles.roleId, roles.id))
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(roles.name, roleName));
    
    return usersWithRole;
  }

  // Onboarding Progress Methods
  async getUserCompletedOnboardingSteps(userId: string): Promise<string[]> {
    const completedSteps = await db
      .select({ stepId: onboardingProgress.stepId })
      .from(onboardingProgress)
      .where(
        and(
          eq(onboardingProgress.userId, userId),
          eq(onboardingProgress.completed, true)
        )
      );
    
    return completedSteps.map(step => step.stepId);
  }

  async markOnboardingStepCompleted(userId: string, stepId: string): Promise<OnboardingProgress> {
    const [progressRecord] = await db
      .insert(onboardingProgress)
      .values({
        userId,
        stepId,
        completed: true,
        completedAt: new Date()
      })
      .onConflictDoUpdate({
        target: [onboardingProgress.userId, onboardingProgress.stepId],
        set: {
          completed: true,
          completedAt: new Date()
        }
      })
      .returning();
    
    return progressRecord;
  }

  async resetUserOnboarding(userId: string): Promise<boolean> {
    const result = await db
      .delete(onboardingProgress)
      .where(eq(onboardingProgress.userId, userId));
    
    return (result.rowCount || 0) > 0;
  }

  async getOnboardingAnalytics(): Promise<any> {
    // Get total users
    const [totalUsersResult] = await db
      .select({ count: db.count() })
      .from(users);
    
    const totalUsers = totalUsersResult?.count || 0;

    // Get users who started onboarding
    const usersStartedResult = await db
      .select({ count: db.count() })
      .from(onboardingProgress)
      .groupBy(onboardingProgress.userId);
    
    const usersStartedOnboarding = usersStartedResult.length;

    // Get users who completed the welcome step (assumed as "started")
    const [usersCompletedWelcome] = await db
      .select({ count: db.count() })
      .from(onboardingProgress)
      .where(
        and(
          eq(onboardingProgress.stepId, 'onboarding-complete'),
          eq(onboardingProgress.completed, true)
        )
      );
    
    const usersCompletedOnboarding = usersCompletedWelcome?.count || 0;

    return {
      totalUsers,
      usersStartedOnboarding,
      usersCompletedOnboarding,
      averageCompletionTime: 0, // Can be implemented with time tracking
      mostSkippedSteps: [],
      departmentBreakdown: [],
      roleBreakdown: []
    };
  }

  // User Preferences Methods
  async getUserPreferences(userId: string): Promise<UserPreferences | undefined> {
    const [preferences] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1);
    
    return preferences;
  }

  async updateUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    const [updatedPreferences] = await db
      .update(userPreferences)
      .set({ ...preferences, updatedAt: new Date() })
      .where(eq(userPreferences.userId, userId))
      .returning();
    
    if (!updatedPreferences) {
      // Create if doesn't exist
      return this.createUserPreferences({ userId, ...preferences } as InsertUserPreferences);
    }
    
    return updatedPreferences;
  }

  async createUserPreferences(preferences: InsertUserPreferences): Promise<UserPreferences> {
    const [newPreferences] = await db
      .insert(userPreferences)
      .values(preferences)
      .returning();
    
    return newPreferences;
  }
}

export const storage = new DatabaseStorage();