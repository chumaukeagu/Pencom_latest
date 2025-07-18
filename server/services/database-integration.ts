import { db } from "../db";
import { databaseSources } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import type { UserContext } from "@shared/schema";
import { DataMaskingService } from "./data-masking";

// Database integration service for multi-source data access
export class DatabaseIntegrationService {
  // Get available database sources for a user's department
  static async getAvailableSources(userContext: UserContext) {
    try {
      return await db
        .select()
        .from(databaseSources)
        .where(
          and(
            eq(databaseSources.isActive, true),
            eq(databaseSources.departmentId, userContext.departmentId)
          )
        );
    } catch (error) {
      console.error("Error getting database sources:", error);
      return [];
    }
  }

  // Execute query on external database with proper access control
  static async executeQuery(
    sourceId: number,
    query: string,
    userContext: UserContext,
    intent: string = "query"
  ) {
    try {
      // Get database source configuration
      const [source] = await db
        .select()
        .from(databaseSources)
        .where(
          and(
            eq(databaseSources.id, sourceId),
            eq(databaseSources.isActive, true),
            eq(databaseSources.departmentId, userContext.departmentId)
          )
        )
        .limit(1);

      if (!source) {
        throw new Error("Database source not found or access denied");
      }

      // Check access level permissions
      if (!this.hasQueryPermission(source.accessLevel, intent)) {
        throw new Error(`Access denied - insufficient permissions for ${intent} operation`);
      }

      // Execute query based on database type
      let results;
      switch (source.type) {
        case 'postgresql':
          results = await this.executePostgreSQLQuery(source.connectionString, query);
          break;
        case 'mysql':
          results = await this.executeMySQLQuery(source.connectionString, query);
          break;
        case 'mongodb':
          results = await this.executeMongoQuery(source.connectionString, query);
          break;
        default:
          throw new Error(`Unsupported database type: ${source.type}`);
      }

      // Apply data masking based on user context
      const maskedResults = await DataMaskingService.maskData(results, userContext);

      return {
        source: source.name,
        type: source.type,
        data: maskedResults,
        masked: true,
        recordCount: Array.isArray(maskedResults) ? maskedResults.length : 1
      };
    } catch (error) {
      console.error("Error executing database query:", error);
      throw error;
    }
  }

  // Check if user has permission for specific query type
  private static hasQueryPermission(accessLevel: string, intent: string): boolean {
    const permissionMatrix = {
      "read-only": ["query", "summarize", "analyze"],
      "read-write": ["query", "summarize", "analyze", "update"],
      "full-access": ["query", "summarize", "analyze", "update", "delete", "report"]
    };

    const allowedIntents = permissionMatrix[accessLevel as keyof typeof permissionMatrix] || [];
    return allowedIntents.includes(intent);
  }

  // Execute PostgreSQL query
  private static async executePostgreSQLQuery(connectionString: string, query: string) {
    // In production, use proper PostgreSQL client
    // For demo, simulate database response
    return this.simulateQueryResults(query, 'postgresql');
  }

  // Execute MySQL query
  private static async executeMySQLQuery(connectionString: string, query: string) {
    // In production, use proper MySQL client
    // For demo, simulate database response
    return this.simulateQueryResults(query, 'mysql');
  }

  // Execute MongoDB query
  private static async executeMongoQuery(connectionString: string, query: string) {
    // In production, use proper MongoDB client
    // For demo, simulate database response
    return this.simulateQueryResults(query, 'mongodb');
  }

  // Simulate query results for demo purposes
  private static simulateQueryResults(query: string, dbType: string) {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('employee') || lowerQuery.includes('staff')) {
      return [
        {
          employee_id: 'EMP001',
          name: 'John Doe',
          department: 'HR',
          salary: 75000,
          email: 'john.doe@company.com',
          phone: '+1-555-0123',
          ssn: '123-45-6789',
          hire_date: '2020-01-15'
        },
        {
          employee_id: 'EMP002',
          name: 'Jane Smith',
          department: 'Finance',
          salary: 85000,
          email: 'jane.smith@company.com',
          phone: '+1-555-0124',
          ssn: '987-65-4321',
          hire_date: '2019-03-22'
        }
      ];
    }

    if (lowerQuery.includes('financial') || lowerQuery.includes('budget')) {
      return [
        {
          department: 'HR',
          budget_allocated: 500000,
          budget_spent: 425000,
          budget_remaining: 75000,
          quarter: 'Q1 2024',
          cost_center: 'CC-HR-001'
        },
        {
          department: 'Finance',
          budget_allocated: 750000,
          budget_spent: 680000,
          budget_remaining: 70000,
          quarter: 'Q1 2024',
          cost_center: 'CC-FIN-001'
        }
      ];
    }

    if (lowerQuery.includes('project') || lowerQuery.includes('task')) {
      return [
        {
          project_id: 'PRJ001',
          project_name: 'Digital Transformation Initiative',
          status: 'In Progress',
          assigned_to: 'John Doe',
          deadline: '2024-12-31',
          budget: 250000,
          completion_percentage: 65
        },
        {
          project_id: 'PRJ002',
          project_name: 'Security Compliance Audit',
          status: 'Completed',
          assigned_to: 'Jane Smith',
          deadline: '2024-06-30',
          budget: 150000,
          completion_percentage: 100
        }
      ];
    }

    // Default response for unknown queries
    return {
      message: `Query executed successfully on ${dbType}`,
      query: query,
      timestamp: new Date().toISOString(),
      results: "Data retrieved successfully"
    };
  }

  // Get database schema information
  static async getDatabaseSchema(sourceId: number, userContext: UserContext) {
    try {
      const [source] = await db
        .select()
        .from(databaseSources)
        .where(
          and(
            eq(databaseSources.id, sourceId),
            eq(databaseSources.isActive, true),
            eq(databaseSources.departmentId, userContext.departmentId)
          )
        )
        .limit(1);

      if (!source) {
        throw new Error("Database source not found");
      }

      // Return simulated schema for demo
      return {
        source: source.name,
        type: source.type,
        schema: {
          tables: [
            {
              name: 'employees',
              columns: [
                { name: 'employee_id', type: 'varchar', sensitive: false },
                { name: 'name', type: 'varchar', sensitive: true },
                { name: 'department', type: 'varchar', sensitive: false },
                { name: 'salary', type: 'decimal', sensitive: true },
                { name: 'email', type: 'varchar', sensitive: true },
                { name: 'phone', type: 'varchar', sensitive: true },
                { name: 'ssn', type: 'varchar', sensitive: true }
              ]
            },
            {
              name: 'departments',
              columns: [
                { name: 'department_id', type: 'int', sensitive: false },
                { name: 'name', type: 'varchar', sensitive: false },
                { name: 'budget', type: 'decimal', sensitive: true },
                { name: 'manager', type: 'varchar', sensitive: false }
              ]
            }
          ]
        }
      };
    } catch (error) {
      console.error("Error getting database schema:", error);
      throw error;
    }
  }

  // Generate safe queries based on user intent
  static generateSafeQuery(intent: string, table: string, filters: any = {}) {
    const safeQueries = {
      query: `SELECT * FROM ${table} WHERE 1=1`,
      summarize: `SELECT COUNT(*) as total, department, AVG(salary) as avg_salary FROM ${table} GROUP BY department`,
      analyze: `SELECT department, COUNT(*) as headcount, MIN(hire_date) as earliest_hire FROM ${table} GROUP BY department`,
      report: `SELECT department, COUNT(*) as total_employees, SUM(salary) as total_salary FROM ${table} GROUP BY department ORDER BY total_salary DESC`
    };

    let query = safeQueries[intent as keyof typeof safeQueries] || safeQueries.query;
    
    // Add filters safely
    Object.entries(filters).forEach(([key, value]) => {
      if (typeof value === 'string') {
        query += ` AND ${key} = '${value.replace(/'/g, "''")}'`;
      } else {
        query += ` AND ${key} = ${value}`;
      }
    });

    return query;
  }
}