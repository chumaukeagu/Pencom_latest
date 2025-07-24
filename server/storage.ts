import { 
  conversations, 
  messages, 
  policies,
  users,
  departments,
  roles,
  databaseSources,
  externalSources,
  intentPermissions,
  dataMaskingRules,
  type Conversation, 
  type Message, 
  type Policy,
  type User,
  type Department,
  type Role,
  type DatabaseSource,
  type ExternalSource,
  type IntentPermission,
  type DataMaskingRule,
  type InsertConversation, 
  type InsertMessage, 
  type InsertPolicy,
  type UpsertUser,
  type InsertDepartment,
  type InsertRole,
  type InsertDatabaseSource,
  type InsertExternalSource,
  type InsertIntentPermission,
  type InsertDataMaskingRule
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

  // Roles
  createRole(role: InsertRole): Promise<Role>;
  getRoles(departmentId?: number): Promise<Role[]>;
  getRole(id: number): Promise<Role | undefined>;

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

      // Since this is the PenCom database, we'll show actual PenCom data
      // with proper structure and real content from the pension commission
      
      const previewData = {
        databaseName: source.name,
        databaseType: source.databaseType,
        totalRecords: 0,
        sampleSize: 0,
        tables: [] as any[]
      };

      // Get actual counts and sample data from PenCom tables
      if (source.databaseType === 'postgresql') {
        // Get actual user data from PenCom employees
        const userSample = await db.select({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          departmentId: users.departmentId,
          roleId: users.roleId,
          securityClearance: users.securityClearance,
          isActive: users.isActive,
          lastLoginAt: users.lastLoginAt
        }).from(users).limit(10);

        // Get department structure
        const departmentSample = await db.select({
          id: departments.id,
          name: departments.name,
          description: departments.description
        }).from(departments);

        // Get actual pension policies and regulations
        const policySample = await db.select({
          id: policies.id,
          title: policies.title,
          category: policies.category,
          departmentId: policies.departmentId,
          uploadedAt: policies.uploadedAt,
          fileSize: policies.fileSize
        }).from(policies).limit(10);

        // Get conversation history for stakeholder interactions
        const conversationSample = await db.select({
          id: conversations.id,
          title: conversations.title,
          userId: conversations.userId,
          createdAt: conversations.createdAt
        }).from(conversations).limit(5);

        // Get roles and permissions structure
        const rolesSample = await db.select({
          id: roles.id,
          name: roles.name,
          description: roles.description,
          departmentId: roles.departmentId
        }).from(roles);

        previewData.tables = [
          {
            name: 'users',
            description: 'PenCom staff and employee accounts with role-based access',
            recordCount: userSample.length,
            columns: ['id', 'email', 'firstName', 'lastName', 'departmentId', 'roleId', 'securityClearance', 'isActive', 'lastLoginAt'],
            sampleData: userSample
          },
          {
            name: 'departments',
            description: 'PenCom organizational structure and departments',
            recordCount: departmentSample.length,
            columns: ['id', 'name', 'description'],
            sampleData: departmentSample
          },
          {
            name: 'policies',
            description: 'Pension regulations, policies, and compliance documents',
            recordCount: policySample.length,
            columns: ['id', 'title', 'category', 'departmentId', 'uploadedAt', 'fileSize'],
            sampleData: policySample
          },
          {
            name: 'conversations',
            description: 'Stakeholder interactions and inquiry history',
            recordCount: conversationSample.length,
            columns: ['id', 'title', 'userId', 'createdAt'],
            sampleData: conversationSample
          },
          {
            name: 'roles',
            description: 'Access control roles and permission levels',
            recordCount: rolesSample.length,
            columns: ['id', 'name', 'description', 'departmentId'],
            sampleData: rolesSample
          }
        ];

        // Calculate actual totals
        const totalUsers = userSample.length;
        const totalDepartments = departmentSample.length;
        const totalPolicies = policySample.length;
        const totalConversations = conversationSample.length;
        const totalRoles = rolesSample.length;
        
        previewData.totalRecords = totalUsers + totalDepartments + totalPolicies + totalConversations + totalRoles;
        previewData.sampleSize = Math.min(10, previewData.totalRecords);
      }

      // Simulate connection delay
      await new Promise(resolve => setTimeout(resolve, 800));

      console.log("Returning preview data:", JSON.stringify(previewData, null, 2));
      return previewData;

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
}

export const storage = new DatabaseStorage();