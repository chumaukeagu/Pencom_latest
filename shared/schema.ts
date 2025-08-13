import { pgTable, text, serial, integer, boolean, timestamp, varchar, jsonb, index, real, bigint, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table (mandatory for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (mandatory for Replit Auth) - Enhanced RBAC
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  departmentId: integer("department_id"),
  roleId: integer("role_id"),
  securityClearance: text("security_clearance").default("basic"),
  isActive: boolean("is_active").default(true),
  isLocked: boolean("is_locked").default(false),
  failedLoginAttempts: integer("failed_login_attempts").default(0),
  lockedUntil: timestamp("locked_until"),
  mfaEnabled: boolean("mfa_enabled").default(false),
  mfaSecret: text("mfa_secret"),
  mfaBackupCodes: text("mfa_backup_codes"),
  passwordHash: varchar("password_hash", { length: 255 }),
  lastLoginAt: timestamp("last_login_at"),
  passwordChangedAt: timestamp("password_changed_at"),
  mustChangePassword: boolean("must_change_password").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Departments table
export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  code: varchar("code", { length: 10 }).notNull().unique(),
  isActive: boolean("is_active").default(true),
  parentId: integer("parent_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Roles table - Enhanced RBAC
export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  departmentId: integer("department_id"),
  permissions: text("permissions").array().default([]),
  securityClearance: varchar("security_clearance", { length: 50 }).default("basic"),
  canAccessAllDepartments: boolean("can_access_all_departments").default(false),
  canManageUsers: boolean("can_manage_users").default(false),
  canManageRoles: boolean("can_manage_roles").default(false),
  canViewAuditLogs: boolean("can_view_audit_logs").default(false),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Permissions table for granular access control
export const permissions = pgTable("permissions", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  category: varchar("category", { length: 50 }).notNull(), // 'system', 'data', 'user', 'department'
  resource: varchar("resource", { length: 100 }).notNull(), // 'conversations', 'policies', 'users', etc.
  action: varchar("action", { length: 50 }).notNull(), // 'create', 'read', 'update', 'delete', 'manage'
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Role-Permission junction table
export const rolePermissions = pgTable("role_permissions", {
  id: serial("id").primaryKey(),
  roleId: integer("role_id").notNull(),
  permissionId: integer("permission_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.roleId, table.permissionId),
]);

// User sessions for authentication tracking
export const userSessions = pgTable("user_sessions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  sessionToken: varchar("session_token", { length: 255 }).notNull().unique(),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  isActive: boolean("is_active").default(true),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  lastAccessedAt: timestamp("last_accessed_at").defaultNow(),
});

// Audit logs for security and compliance
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id"),
  action: varchar("action", { length: 100 }).notNull(),
  resource: varchar("resource", { length: 100 }).notNull(),
  resourceId: varchar("resource_id", { length: 100 }),
  oldValues: jsonb("old_values"),
  newValues: jsonb("new_values"),
  details: jsonb("details"),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  success: boolean("success").default(true),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("audit_logs_user_id_idx").on(table.userId),
  index("audit_logs_action_idx").on(table.action),
  index("audit_logs_resource_idx").on(table.resource),
  index("audit_logs_created_at_idx").on(table.createdAt),
]);

// Onboarding Progress Table
export const onboardingProgress = pgTable("onboarding_progress", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  stepId: varchar("step_id", { length: 100 }).notNull(),
  completed: boolean("completed").default(false),
  completedAt: timestamp("completed_at"),
  timeSpentMinutes: integer("time_spent_minutes").default(0),
  skipped: boolean("skipped").default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.userId, table.stepId),
  index("onboarding_progress_user_id_idx").on(table.userId),
]);

// Onboarding Tasks Table (for custom tasks and tracking)
export const onboardingTasks = pgTable("onboarding_tasks", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  taskType: varchar("task_type", { length: 50 }).notNull(), // 'tutorial', 'interactive', 'setup'
  taskId: varchar("task_id", { length: 100 }).notNull(),
  taskTitle: varchar("task_title", { length: 200 }).notNull(),
  status: varchar("status", { length: 20 }).default("pending"), // 'pending', 'in_progress', 'completed', 'skipped'
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  data: jsonb("data").default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

// User Preferences Table
export const userPreferences = pgTable("user_preferences", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().unique(),
  theme: varchar("theme", { length: 20 }).default("light"), // 'light', 'dark', 'auto'
  language: varchar("language", { length: 10 }).default("en"), // 'en', 'fr', 'es', etc.
  timezone: varchar("timezone", { length: 50 }).default("UTC"),
  notifications: jsonb("notifications").default({
    email: true,
    browser: true,
    sms: false,
    onboarding: true
  }),
  onboardingPreferences: jsonb("onboarding_preferences").default({
    showHints: true,
    autoProgress: false,
    skipOptionalSteps: false,
    preferredPace: "normal" // 'slow', 'normal', 'fast'
  }),
  workPreferences: jsonb("work_preferences").default({
    defaultDashboard: "overview",
    showWelcomeMessage: true,
    compactMode: false
  }),
  privacySettings: jsonb("privacy_settings").default({
    shareAnalytics: true,
    allowPersonalization: true,
    trackUsagePatterns: true
  }),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Database sources table
export const databaseSources = pgTable("database_sources", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  connectionString: text("connection_string"),
  databaseType: varchar("database_type", { length: 50 }),
  departmentId: integer("department_id"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Enhanced conversations table with department and user context
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  userId: varchar("user_id").default("guest"), // Default to guest for existing conversations
  departmentId: integer("department_id"),
  contextType: text("context_type").default("general"), // general, policy, database, etc.
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Enhanced messages table with intent tracking
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull(),
  content: text("content").notNull(),
  isUser: boolean("is_user").notNull(),
  intent: text("intent"), // query, update, summarize, etc.
  confidence: integer("confidence").default(80),
  maskedContent: text("masked_content"), // for data masking
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Enhanced policies table with department access control
export const policies = pgTable("policies", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull(),
  departmentId: integer("department_id"),
  accessLevel: text("access_level").default("public"), // public, department, restricted
  fileName: text("file_name"),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// External sources table (already exists, enhanced)
export const externalSources = pgTable("external_sources", {
  id: varchar("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  url: text("url").notNull(),
  description: text("description"),
  category: varchar("category", { length: 50 }),
  departmentId: integer("department_id"),
  isActive: boolean("is_active").default(true),
  searchKeywords: text("search_keywords").array().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

// Intent permissions table
export const intentPermissions = pgTable("intent_permissions", {
  id: serial("id").primaryKey(),
  intent: text("intent").notNull(),
  roleId: integer("role_id").notNull(),
  departmentId: integer("department_id"),
  isAllowed: boolean("is_allowed").default(true),
  restrictions: jsonb("restrictions").default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

// Data masking rules table
export const dataMaskingRules = pgTable("data_masking_rules", {
  id: serial("id").primaryKey(),
  fieldPattern: text("field_pattern").notNull(),
  maskingType: text("masking_type").notNull(), // redact, hash, partial, etc.
  roleId: integer("role_id").notNull(),
  departmentId: integer("department_id"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const userRelations = relations(users, ({ one, many }) => ({
  department: one(departments, {
    fields: [users.departmentId],
    references: [departments.id],
  }),
  role: one(roles, {
    fields: [users.roleId],
    references: [roles.id],
  }),
  conversations: many(conversations),
}));

export const departmentRelations = relations(departments, ({ many }) => ({
  users: many(users),
  roles: many(roles),
  policies: many(policies),
  databaseSources: many(databaseSources),
}));

export const roleRelations = relations(roles, ({ one, many }) => ({
  department: one(departments, {
    fields: [roles.departmentId],
    references: [departments.id],
  }),
  users: many(users),
  intentPermissions: many(intentPermissions),
  dataMaskingRules: many(dataMaskingRules),
}));

export const conversationRelations = relations(conversations, ({ one, many }) => ({
  user: one(users, {
    fields: [conversations.userId],
    references: [users.id],
  }),
  department: one(departments, {
    fields: [conversations.departmentId],
    references: [departments.id],
  }),
  messages: many(messages),
}));

export const messageRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
}));

export const policyRelations = relations(policies, ({ one }) => ({
  department: one(departments, {
    fields: [policies.departmentId],
    references: [departments.id],
  }),
}));

// Schema definitions
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertDepartmentSchema = createInsertSchema(departments).omit({
  id: true,
  createdAt: true,
});

export const insertRoleSchema = createInsertSchema(roles).omit({
  id: true,
  createdAt: true,
});

export const insertDatabaseSourceSchema = createInsertSchema(databaseSources).omit({
  id: true,
  createdAt: true,
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export const insertPolicySchema = createInsertSchema(policies).omit({
  id: true,
  uploadedAt: true,
  updatedAt: true,
});

export const insertExternalSourceSchema = createInsertSchema(externalSources).omit({
  createdAt: true,
});

export const insertIntentPermissionSchema = createInsertSchema(intentPermissions).omit({
  id: true,
  createdAt: true,
});

export const insertDataMaskingRuleSchema = createInsertSchema(dataMaskingRules).omit({
  id: true,
  createdAt: true,
});

// Onboarding schemas
export const insertOnboardingProgressSchema = createInsertSchema(onboardingProgress).omit({
  id: true,
  createdAt: true,
});

export const insertOnboardingTaskSchema = createInsertSchema(onboardingTasks).omit({
  id: true,
  createdAt: true,
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Type definitions for user and auth
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Type definitions for enterprise features
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;
export type Department = typeof departments.$inferSelect;

export type InsertRole = z.infer<typeof insertRoleSchema>;
export type Role = typeof roles.$inferSelect;

export type InsertDatabaseSource = z.infer<typeof insertDatabaseSourceSchema>;
export type DatabaseSource = typeof databaseSources.$inferSelect;

export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export type InsertPolicy = z.infer<typeof insertPolicySchema>;
export type Policy = typeof policies.$inferSelect;

export type InsertExternalSource = z.infer<typeof insertExternalSourceSchema>;
export type ExternalSource = typeof externalSources.$inferSelect;

export type InsertIntentPermission = z.infer<typeof insertIntentPermissionSchema>;
export type IntentPermission = typeof intentPermissions.$inferSelect;

export type InsertDataMaskingRule = z.infer<typeof insertDataMaskingRuleSchema>;
export type DataMaskingRule = typeof dataMaskingRules.$inferSelect;

// Onboarding types
export type InsertOnboardingProgress = z.infer<typeof insertOnboardingProgressSchema>;
export type OnboardingProgress = typeof onboardingProgress.$inferSelect;

export type InsertOnboardingTask = z.infer<typeof insertOnboardingTaskSchema>;
export type OnboardingTask = typeof onboardingTasks.$inferSelect;

export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;
export type UserPreferences = typeof userPreferences.$inferSelect;

// Enums for permissions and security
export const SecurityClearance = z.enum(["basic", "confidential", "secret", "top-secret"]);
export const AccessLevel = z.enum(["public", "department", "restricted", "classified"]);
export const Intent = z.enum(["query", "update", "summarize", "analyze", "report", "delete"]);
export const MaskingType = z.enum(["redact", "hash", "partial", "encrypt", "anonymize"]);

// Context types for enhanced user experience
export interface UserContext {
  userId: string;
  departmentId: number;
  roleId: number;
  securityClearance: string;
  permissions: string[];
}

export interface ConversationContext {
  conversationId: number;
  userId: string;
  departmentId?: number;
  contextType: string;
  metadata: Record<string, any>;
}

// AI Response interface with enhanced features
export interface EnhancedAIResponse {
  answer: string;
  relevantPolicies: string[];
  suggestedActions: string[];
  escalateToHR: boolean;
  confidence: number;
  externalSources: Array<{
    name: string;
    url: string;
    relevantInfo: string;
  }>;
  databaseResults?: Array<{
    source: string;
    data: any;
    masked: boolean;
  }>;
  securityWarnings?: string[];
  departmentSpecific?: boolean;
  followUpQuestions?: string[];
}

// Enterprise Analytics Tables
export const analytics = pgTable("analytics", {
  id: serial("id").primaryKey(),
  metricType: varchar("metric_type", { length: 50 }).notNull(),
  metricName: varchar("metric_name", { length: 100 }).notNull(),
  value: real("value").notNull(),
  dimensions: jsonb("dimensions").default({}),
  timestamp: timestamp("timestamp").defaultNow(),
  departmentId: integer("department_id"),
  userId: varchar("user_id"),
});



export const securityEvents = pgTable("security_events", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  eventType: varchar("event_type", { length: 100 }).notNull(),
  severity: varchar("severity", { length: 20 }).notNull(),
  description: text("description"),
  details: jsonb("details").default({}),
  resolved: boolean("resolved").default(false),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by"),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Workflow Tables
export const workflows = pgTable("workflows", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  triggerType: varchar("trigger_type", { length: 50 }).notNull(),
  triggerConditions: text("trigger_conditions").notNull(),
  isActive: boolean("is_active").default(true),
  departmentId: integer("department_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const workflowSteps = pgTable("workflow_steps", {
  id: serial("id").primaryKey(),
  workflowId: integer("workflow_id").notNull(),
  stepNumber: integer("step_number").notNull(),
  stepType: varchar("step_type", { length: 50 }).notNull(),
  configuration: text("configuration").notNull(),
  conditions: text("conditions"),
  nextSteps: text("next_steps"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const workflowExecutions = pgTable("workflow_executions", {
  id: serial("id").primaryKey(),
  workflowId: integer("workflow_id").notNull(),
  status: varchar("status", { length: 20 }).notNull(),
  currentStep: integer("current_step").default(1),
  context: text("context").notNull(),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  executedBy: varchar("executed_by").notNull(),
});

// Integration Tables
export const integrations = pgTable("integrations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  endpoint: text("endpoint").notNull(),
  authType: varchar("auth_type", { length: 50 }).notNull(),
  configuration: text("configuration").notNull(),
  isActive: boolean("is_active").default(true),
  webhookUrl: text("webhook_url"),
  rateLimits: text("rate_limits"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const apiKeys = pgTable("api_keys", {
  id: serial("id").primaryKey(),
  integrationId: integer("integration_id").notNull(),
  keyName: varchar("key_name", { length: 100 }).notNull(),
  keyValue: text("key_value").notNull(),
  expiresAt: timestamp("expires_at"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Voice & Communication Tables
export const voiceInteractions = pgTable("voice_interactions", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull(),
  audioUrl: text("audio_url").notNull(),
  transcript: text("transcript").notNull(),
  confidence: real("confidence").notNull(),
  language: varchar("language", { length: 10 }).notNull(),
  duration: real("duration").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false),
  priority: varchar("priority", { length: 20 }).default("normal"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  readAt: timestamp("read_at"),
});

// Performance & Monitoring Tables
export const performanceMetrics = pgTable("performance_metrics", {
  id: serial("id").primaryKey(),
  metricType: varchar("metric_type", { length: 50 }).notNull(),
  value: real("value").notNull(),
  unit: varchar("unit", { length: 20 }),
  tags: jsonb("tags").default({}),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const systemHealth = pgTable("system_health", {
  id: serial("id").primaryKey(),
  component: varchar("component", { length: 100 }).notNull(),
  status: varchar("status", { length: 20 }).notNull(),
  metrics: jsonb("metrics").default({}),
  lastCheck: timestamp("last_check").defaultNow(),
  alertSent: boolean("alert_sent").default(false),
});

// Business Intelligence Tables
export const dashboards = pgTable("dashboards", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  config: jsonb("config").default({}),
  departmentId: integer("department_id"),
  isPublic: boolean("is_public").default(false),
  createdBy: varchar("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  query: text("query").notNull(),
  parameters: jsonb("parameters").default({}),
  schedule: varchar("schedule", { length: 50 }),
  recipients: text("recipients").array(),
  isActive: boolean("is_active").default(true),
  createdBy: varchar("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  lastRun: timestamp("last_run"),
});

// RBAC Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  department: one(departments, {
    fields: [users.departmentId],
    references: [departments.id],
  }),
  role: one(roles, {
    fields: [users.roleId],
    references: [roles.id],
  }),
  sessions: many(userSessions),
  auditLogs: many(auditLogs),
}));

export const rolesRelations = relations(roles, ({ one, many }) => ({
  department: one(departments, {
    fields: [roles.departmentId],
    references: [departments.id],
  }),
  users: many(users),
  rolePermissions: many(rolePermissions),
}));

export const departmentsRelations = relations(departments, ({ one, many }) => ({
  parent: one(departments, {
    fields: [departments.parentId],
    references: [departments.id],
    relationName: 'parentDepartment',
  }),
  children: many(departments, {
    relationName: 'parentDepartment',
  }),
  users: many(users),
  roles: many(roles),
}));

export const permissionsRelations = relations(permissions, ({ many }) => ({
  rolePermissions: many(rolePermissions),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(roles, {
    fields: [rolePermissions.roleId],
    references: [roles.id],
  }),
  permission: one(permissions, {
    fields: [rolePermissions.permissionId],
    references: [permissions.id],
  }),
}));

export const userSessionsRelations = relations(userSessions, ({ one }) => ({
  user: one(users, {
    fields: [userSessions.userId],
    references: [users.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

// Enhanced type exports for RBAC
export type Permission = typeof permissions.$inferSelect;
export type InsertPermission = typeof permissions.$inferInsert;

export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = typeof rolePermissions.$inferInsert;

export type UserSession = typeof userSessions.$inferSelect;
export type InsertUserSession = typeof userSessions.$inferInsert;

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;
