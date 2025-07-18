import { pgTable, text, serial, integer, boolean, timestamp, varchar, jsonb, index } from "drizzle-orm/pg-core";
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

// User storage table (mandatory for Replit Auth)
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

// Roles table
export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  departmentId: integer("department_id"),
  permissions: text("permissions").array().default([]),
  securityClearance: varchar("security_clearance", { length: 50 }).default("basic"),
  isActive: boolean("is_active").default(true),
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
