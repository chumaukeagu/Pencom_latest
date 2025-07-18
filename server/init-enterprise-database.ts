import { db } from "./db";
import { 
  users, 
  departments, 
  roles, 
  policies, 
  databaseSources, 
  externalSources, 
  intentPermissions, 
  dataMaskingRules,
  conversations,
  messages
} from "@shared/schema";
import { eq } from "drizzle-orm";

export async function initializeEnterpriseDatabase() {
  try {
    console.log("Initializing enterprise database...");

    // Check if already initialized by checking if departments table exists
    try {
      const existingDepartments = await db.select().from(departments).limit(1);
      if (existingDepartments.length > 0) {
        console.log("Enterprise database already initialized");
        return;
      }
    } catch (error) {
      console.log("Enterprise tables not found, will create after schema push");
      return;
    }

    // 1. Create departments
    const departmentData = [
      { name: "Human Resources", description: "Employee relations, benefits, compliance", code: "HR" },
      { name: "Finance", description: "Financial planning, budgeting, accounting", code: "FIN" },
      { name: "Information Technology", description: "System administration, security, support", code: "IT" },
      { name: "Operations", description: "Process optimization, workflow management", code: "OPS" },
      { name: "Legal", description: "Legal compliance, contracts, regulatory affairs", code: "LEG" }
    ];

    const createdDepartments = await db.insert(departments).values(departmentData).returning();
    console.log(`Created ${createdDepartments.length} departments`);

    // 2. Create roles with permissions
    const roleData = [
      {
        name: "Administrator",
        description: "Full system access",
        permissions: ["*"],
        departmentId: createdDepartments[2].id // IT Department
      },
      {
        name: "HR Manager",
        description: "HR department manager",
        permissions: ["hr-full-access", "cross-department-view", "employee-data"],
        departmentId: createdDepartments[0].id
      },
      {
        name: "Finance Manager",
        description: "Finance department manager",
        permissions: ["finance-full-access", "budget-management", "financial-reports"],
        departmentId: createdDepartments[1].id
      },
      {
        name: "Employee",
        description: "Standard employee access",
        permissions: ["basic-access", "self-service"],
        departmentId: null
      },
      {
        name: "IT Support",
        description: "IT support specialist",
        permissions: ["system-access", "user-management", "technical-support"],
        departmentId: createdDepartments[2].id
      }
    ];

    const createdRoles = await db.insert(roles).values(roleData).returning();
    console.log(`Created ${createdRoles.length} roles`);

    // 3. Create sample users
    const userData = [
      {
        id: "admin-001",
        email: "admin@company.com",
        firstName: "System",
        lastName: "Administrator",
        departmentId: createdDepartments[2].id,
        roleId: createdRoles[0].id,
        securityClearance: "top-secret"
      },
      {
        id: "hr-001",
        email: "hr.manager@company.com",
        firstName: "Sarah",
        lastName: "Johnson",
        departmentId: createdDepartments[0].id,
        roleId: createdRoles[1].id,
        securityClearance: "confidential"
      },
      {
        id: "finance-001",
        email: "finance.manager@company.com",
        firstName: "Michael",
        lastName: "Chen",
        departmentId: createdDepartments[1].id,
        roleId: createdRoles[2].id,
        securityClearance: "confidential"
      }
    ];

    const createdUsers = await db.insert(users).values(userData).returning();
    console.log(`Created ${createdUsers.length} users`);

    // 4. Create database sources
    const databaseSourceData = [
      {
        name: "HR Database",
        type: "postgresql",
        connectionString: "postgresql://hr:pass@localhost:5432/hr_db",
        departmentId: createdDepartments[0].id,
        accessLevel: "read-write"
      },
      {
        name: "Finance Database",
        type: "postgresql",
        connectionString: "postgresql://finance:pass@localhost:5432/finance_db",
        departmentId: createdDepartments[1].id,
        accessLevel: "read-write"
      },
      {
        name: "Analytics Warehouse",
        type: "postgresql",
        connectionString: "postgresql://analytics:pass@localhost:5432/analytics_db",
        departmentId: null, // Global access
        accessLevel: "read-only"
      }
    ];

    const createdDatabaseSources = await db.insert(databaseSources).values(databaseSourceData).returning();
    console.log(`Created ${createdDatabaseSources.length} database sources`);

    // 5. Create enhanced policies with department access
    const policyData = [
      {
        title: "Employee Data Privacy Policy",
        content: "All employee personal data must be handled according to privacy regulations. Access is restricted to authorized personnel only. Data retention policies apply to all employee records.",
        category: "Privacy",
        departmentId: createdDepartments[0].id,
        accessLevel: "department"
      },
      {
        title: "Financial Data Security Policy",
        content: "Financial information requires confidential handling. All financial data must be encrypted at rest and in transit. Access logging is mandatory for all financial database operations.",
        category: "Security",
        departmentId: createdDepartments[1].id,
        accessLevel: "department"
      },
      {
        title: "Multi-Department Collaboration Policy",
        content: "Cross-departmental projects require proper authorization. Information sharing between departments must follow established protocols. Regular security reviews are mandatory.",
        category: "Collaboration",
        departmentId: null,
        accessLevel: "public"
      },
      {
        title: "System Access Control Policy",
        content: "All system access must be authorized and monitored. Role-based access control is enforced across all systems. Regular access reviews are mandatory.",
        category: "Security",
        departmentId: createdDepartments[2].id,
        accessLevel: "department"
      }
    ];

    const createdPolicies = await db.insert(policies).values(policyData).returning();
    console.log(`Created ${createdPolicies.length} enhanced policies`);

    // 6. Create external sources with department mapping
    const externalSourceData = [
      {
        id: "hr-external-001",
        name: "Labor Department Guidelines",
        url: "https://dol.gov/compliance",
        keywords: ["labor", "compliance", "employment", "wages"],
        departmentId: createdDepartments[0].id
      },
      {
        id: "finance-external-001",
        name: "Financial Reporting Standards",
        url: "https://fasb.org/standards",
        keywords: ["financial", "reporting", "accounting", "standards"],
        departmentId: createdDepartments[1].id
      },
      {
        id: "global-external-001",
        name: "Corporate Governance Guidelines",
        url: "https://sec.gov/governance",
        keywords: ["governance", "compliance", "corporate", "regulations"],
        departmentId: null
      }
    ];

    const createdExternalSources = await db.insert(externalSources).values(externalSourceData).returning();
    console.log(`Created ${createdExternalSources.length} external sources`);

    // 7. Create intent permissions
    const intentPermissionData = [
      // Administrator permissions
      { intent: "query", roleId: createdRoles[0].id, departmentId: null },
      { intent: "update", roleId: createdRoles[0].id, departmentId: null },
      { intent: "delete", roleId: createdRoles[0].id, departmentId: null },
      { intent: "analyze", roleId: createdRoles[0].id, departmentId: null },
      { intent: "report", roleId: createdRoles[0].id, departmentId: null },
      
      // HR Manager permissions
      { intent: "query", roleId: createdRoles[1].id, departmentId: createdDepartments[0].id },
      { intent: "update", roleId: createdRoles[1].id, departmentId: createdDepartments[0].id },
      { intent: "analyze", roleId: createdRoles[1].id, departmentId: createdDepartments[0].id },
      { intent: "report", roleId: createdRoles[1].id, departmentId: createdDepartments[0].id },
      
      // Finance Manager permissions
      { intent: "query", roleId: createdRoles[2].id, departmentId: createdDepartments[1].id },
      { intent: "update", roleId: createdRoles[2].id, departmentId: createdDepartments[1].id },
      { intent: "analyze", roleId: createdRoles[2].id, departmentId: createdDepartments[1].id },
      { intent: "report", roleId: createdRoles[2].id, departmentId: createdDepartments[1].id },
      
      // Employee permissions
      { intent: "query", roleId: createdRoles[3].id, departmentId: null },
      { intent: "summarize", roleId: createdRoles[3].id, departmentId: null }
    ];

    const createdIntentPermissions = await db.insert(intentPermissions).values(intentPermissionData).returning();
    console.log(`Created ${createdIntentPermissions.length} intent permissions`);

    // 8. Create data masking rules
    const dataMaskingRuleData = [
      {
        fieldPattern: "ssn|social_security|tax_id",
        maskingType: "redact",
        roleId: createdRoles[3].id, // Employee
        departmentId: null
      },
      {
        fieldPattern: "salary|wage|compensation",
        maskingType: "hash",
        roleId: createdRoles[3].id, // Employee
        departmentId: null
      },
      {
        fieldPattern: "phone|personal_phone|mobile",
        maskingType: "partial",
        roleId: createdRoles[3].id, // Employee
        departmentId: null
      },
      {
        fieldPattern: "email|personal_email",
        maskingType: "partial",
        roleId: createdRoles[3].id, // Employee
        departmentId: null
      }
    ];

    const createdDataMaskingRules = await db.insert(dataMaskingRules).values(dataMaskingRuleData).returning();
    console.log(`Created ${createdDataMaskingRules.length} data masking rules`);

    console.log("Enterprise database initialization completed successfully!");
    
    return {
      departments: createdDepartments,
      roles: createdRoles,
      users: createdUsers,
      policies: createdPolicies,
      databaseSources: createdDatabaseSources,
      externalSources: createdExternalSources,
      intentPermissions: createdIntentPermissions,
      dataMaskingRules: createdDataMaskingRules
    };

  } catch (error) {
    console.error("Error initializing enterprise database:", error);
    throw error;
  }
}