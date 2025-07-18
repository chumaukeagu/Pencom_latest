import { db } from "../db";
import { 
  users, conversations, messages, policies, departments, 
  securityEvents, auditLogs, performanceMetrics, integrations, workflows 
} from "@shared/schema";
import { eq, and, count, desc, asc, sql, between, gte, lte, like } from "drizzle-orm";

export interface ReportFilter {
  dateRange?: {
    start: Date;
    end: Date;
  };
  departmentId?: number;
  userId?: string;
  reportType?: string;
  customFilters?: Record<string, any>;
}

export interface ReportData {
  id: string;
  title: string;
  description: string;
  type: 'analytics' | 'compliance' | 'operational' | 'financial' | 'security';
  data: any[];
  metadata: {
    generatedAt: Date;
    generatedBy: string;
    recordCount: number;
    dateRange?: {
      start: Date;
      end: Date;
    };
  };
  charts?: {
    type: 'bar' | 'line' | 'pie' | 'doughnut';
    data: any;
    labels: string[];
  }[];
}

export class ReportsService {
  // Generate user activity report
  static async generateUserActivityReport(filters: ReportFilter): Promise<ReportData> {
    const { dateRange, departmentId } = filters;
    
    let query = db
      .select({
        userId: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        department: departments.name,
        lastLogin: users.lastLoginAt,
        totalConversations: count(conversations.id),
        totalMessages: count(messages.id),
        isActive: users.isActive
      })
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .leftJoin(conversations, eq(conversations.userId, users.id))
      .leftJoin(messages, eq(messages.conversationId, conversations.id))
      .groupBy(users.id, users.firstName, users.lastName, users.email, departments.name, users.lastLoginAt, users.isActive);

    if (departmentId) {
      query = query.where(eq(users.departmentId, departmentId));
    }

    if (dateRange) {
      query = query.where(
        and(
          gte(users.lastLoginAt, dateRange.start),
          lte(users.lastLoginAt, dateRange.end)
        )
      );
    }

    const data = await query;

    return {
      id: `user-activity-${Date.now()}`,
      title: 'User Activity Report',
      description: 'Comprehensive user engagement and activity analytics',
      type: 'analytics',
      data,
      metadata: {
        generatedAt: new Date(),
        generatedBy: 'system',
        recordCount: data.length,
        dateRange: dateRange
      },
      charts: [
        {
          type: 'bar',
          data: data.map(user => user.totalConversations),
          labels: data.map(user => `${user.firstName} ${user.lastName}`)
        }
      ]
    };
  }

  // Generate conversation analytics report
  static async generateConversationReport(filters: ReportFilter): Promise<ReportData> {
    const { dateRange, departmentId } = filters;
    
    let query = db
      .select({
        conversationId: conversations.id,
        title: conversations.title,
        department: departments.name,
        userId: conversations.userId,
        messageCount: count(messages.id),
        createdAt: conversations.createdAt,
        lastMessageAt: sql<Date>`MAX(${messages.createdAt})`,
        avgResponseTime: sql<number>`AVG(EXTRACT(EPOCH FROM (${messages.createdAt} - LAG(${messages.createdAt}) OVER (PARTITION BY ${conversations.id} ORDER BY ${messages.createdAt}))))`
      })
      .from(conversations)
      .leftJoin(users, eq(conversations.userId, users.id))
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .leftJoin(messages, eq(messages.conversationId, conversations.id))
      .groupBy(conversations.id, conversations.title, departments.name, conversations.userId, conversations.createdAt);

    if (departmentId) {
      query = query.where(eq(users.departmentId, departmentId));
    }

    if (dateRange) {
      query = query.where(
        and(
          gte(conversations.createdAt, dateRange.start),
          lte(conversations.createdAt, dateRange.end)
        )
      );
    }

    const data = await query;

    return {
      id: `conversation-analytics-${Date.now()}`,
      title: 'Conversation Analytics Report',
      description: 'Analysis of conversation patterns and engagement metrics',
      type: 'analytics',
      data,
      metadata: {
        generatedAt: new Date(),
        generatedBy: 'system',
        recordCount: data.length,
        dateRange: dateRange
      },
      charts: [
        {
          type: 'line',
          data: data.map(conv => conv.messageCount),
          labels: data.map(conv => conv.title?.substring(0, 20) + '...')
        }
      ]
    };
  }

  // Generate security compliance report
  static async generateSecurityReport(filters: ReportFilter): Promise<ReportData> {
    const { dateRange } = filters;
    
    let securityQuery = db
      .select({
        eventId: securityEvents.id,
        eventType: securityEvents.eventType,
        severity: securityEvents.severity,
        source: securityEvents.source,
        userId: securityEvents.userId,
        resolved: securityEvents.resolved,
        createdAt: securityEvents.createdAt,
        resolvedAt: securityEvents.resolvedAt
      })
      .from(securityEvents);

    if (dateRange) {
      securityQuery = securityQuery.where(
        and(
          gte(securityEvents.createdAt, dateRange.start),
          lte(securityEvents.createdAt, dateRange.end)
        )
      );
    }

    const securityData = await securityQuery;

    // Get MFA adoption metrics
    const mfaStats = await db
      .select({
        totalUsers: count(),
        mfaEnabled: count(sql`CASE WHEN ${users.mfaEnabled} = true THEN 1 END`),
        mfaDisabled: count(sql`CASE WHEN ${users.mfaEnabled} = false THEN 1 END`)
      })
      .from(users);

    const data = {
      securityEvents: securityData,
      mfaStats: mfaStats[0],
      summary: {
        totalSecurityEvents: securityData.length,
        resolvedEvents: securityData.filter(event => event.resolved).length,
        criticalEvents: securityData.filter(event => event.severity === 'critical').length,
        mfaAdoptionRate: mfaStats[0] ? (mfaStats[0].mfaEnabled / mfaStats[0].totalUsers) * 100 : 0
      }
    };

    return {
      id: `security-compliance-${Date.now()}`,
      title: 'Security & Compliance Report',
      description: 'Security incidents, MFA adoption, and compliance metrics',
      type: 'security',
      data: [data],
      metadata: {
        generatedAt: new Date(),
        generatedBy: 'system',
        recordCount: securityData.length,
        dateRange: dateRange
      },
      charts: [
        {
          type: 'pie',
          data: [data.summary.resolvedEvents, data.summary.totalSecurityEvents - data.summary.resolvedEvents],
          labels: ['Resolved', 'Unresolved']
        }
      ]
    };
  }

  // Generate policy engagement report
  static async generatePolicyReport(filters: ReportFilter): Promise<ReportData> {
    const { dateRange } = filters;
    
    // Get policy access statistics from messages that reference policies
    const policyStats = await db
      .select({
        policyId: policies.id,
        policyTitle: policies.title,
        category: policies.category,
        uploadedAt: policies.uploadedAt,
        fileSize: policies.fileSize,
        // Count references in messages (simplified - in reality would need better text analysis)
        referenceCount: count(messages.id)
      })
      .from(policies)
      .leftJoin(messages, like(messages.content, sql`'%' || ${policies.title} || '%'`))
      .groupBy(policies.id, policies.title, policies.category, policies.uploadedAt, policies.fileSize);

    const data = await policyStats;

    return {
      id: `policy-engagement-${Date.now()}`,
      title: 'Policy Engagement Report',
      description: 'Analysis of policy document usage and engagement',
      type: 'compliance',
      data,
      metadata: {
        generatedAt: new Date(),
        generatedBy: 'system',
        recordCount: data.length,
        dateRange: dateRange
      },
      charts: [
        {
          type: 'bar',
          data: data.map(policy => policy.referenceCount),
          labels: data.map(policy => policy.policyTitle?.substring(0, 30) + '...')
        }
      ]
    };
  }

  // Generate department performance report
  static async generateDepartmentReport(filters: ReportFilter): Promise<ReportData> {
    const { dateRange } = filters;
    
    const departmentStats = await db
      .select({
        departmentId: departments.id,
        departmentName: departments.name,
        departmentCode: departments.code,
        totalUsers: count(users.id),
        activeUsers: count(sql`CASE WHEN ${users.isActive} = true THEN 1 END`),
        totalConversations: count(conversations.id),
        totalMessages: count(messages.id),
        avgConversationsPerUser: sql<number>`CAST(COUNT(${conversations.id}) AS FLOAT) / NULLIF(COUNT(${users.id}), 0)`
      })
      .from(departments)
      .leftJoin(users, eq(departments.id, users.departmentId))
      .leftJoin(conversations, eq(users.id, conversations.userId))
      .leftJoin(messages, eq(conversations.id, messages.conversationId))
      .groupBy(departments.id, departments.name, departments.code);

    const data = await departmentStats;

    return {
      id: `department-performance-${Date.now()}`,
      title: 'Department Performance Report',
      description: 'Cross-department usage and engagement analysis',
      type: 'operational',
      data,
      metadata: {
        generatedAt: new Date(),
        generatedBy: 'system',
        recordCount: data.length,
        dateRange: dateRange
      },
      charts: [
        {
          type: 'doughnut',
          data: data.map(dept => dept.totalUsers),
          labels: data.map(dept => dept.departmentName || 'Unknown')
        }
      ]
    };
  }

  // Generate system performance report
  static async generateSystemReport(filters: ReportFilter): Promise<ReportData> {
    const { dateRange } = filters;
    
    let metricsQuery = db
      .select({
        metricType: performanceMetrics.metricType,
        value: performanceMetrics.value,
        unit: performanceMetrics.unit,
        timestamp: performanceMetrics.timestamp,
        tags: performanceMetrics.tags
      })
      .from(performanceMetrics)
      .orderBy(desc(performanceMetrics.timestamp));

    if (dateRange) {
      metricsQuery = metricsQuery.where(
        and(
          gte(performanceMetrics.timestamp, dateRange.start),
          lte(performanceMetrics.timestamp, dateRange.end)
        )
      );
    }

    const metricsData = await metricsQuery;

    // Aggregate metrics by type
    const aggregatedMetrics = metricsData.reduce((acc, metric) => {
      if (!acc[metric.metricType]) {
        acc[metric.metricType] = {
          type: metric.metricType,
          unit: metric.unit,
          values: [],
          avg: 0,
          min: 0,
          max: 0,
          latest: 0
        };
      }
      acc[metric.metricType].values.push(metric.value);
      return acc;
    }, {} as Record<string, any>);

    // Calculate statistics
    Object.keys(aggregatedMetrics).forEach(type => {
      const values = aggregatedMetrics[type].values;
      aggregatedMetrics[type].avg = values.reduce((sum, val) => sum + val, 0) / values.length;
      aggregatedMetrics[type].min = Math.min(...values);
      aggregatedMetrics[type].max = Math.max(...values);
      aggregatedMetrics[type].latest = values[0] || 0;
    });

    const data = Object.values(aggregatedMetrics);

    return {
      id: `system-performance-${Date.now()}`,
      title: 'System Performance Report',
      description: 'Technical performance metrics and system health analysis',
      type: 'operational',
      data,
      metadata: {
        generatedAt: new Date(),
        generatedBy: 'system',
        recordCount: data.length,
        dateRange: dateRange
      },
      charts: [
        {
          type: 'line',
          data: data.map(metric => metric.avg),
          labels: data.map(metric => metric.type)
        }
      ]
    };
  }

  // Generate custom report based on SQL query
  static async generateCustomReport(
    title: string,
    description: string,
    query: string,
    parameters: Record<string, any> = {}
  ): Promise<ReportData> {
    try {
      // Execute raw SQL query with parameters
      const data = await db.execute(sql.raw(query, Object.values(parameters)));
      
      return {
        id: `custom-report-${Date.now()}`,
        title,
        description,
        type: 'analytics',
        data: data.rows,
        metadata: {
          generatedAt: new Date(),
          generatedBy: 'system',
          recordCount: data.rows.length
        }
      };
    } catch (error) {
      throw new Error(`Failed to execute custom report query: ${error.message}`);
    }
  }

  // Export report data to CSV
  static async exportToCSV(reportData: ReportData): Promise<string> {
    if (!reportData.data || reportData.data.length === 0) {
      return '';
    }

    const headers = Object.keys(reportData.data[0]);
    const csvHeaders = headers.join(',');
    
    const csvRows = reportData.data.map(row => 
      headers.map(header => {
        const value = row[header];
        if (value === null || value === undefined) return '';
        if (typeof value === 'string' && value.includes(',')) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return String(value);
      }).join(',')
    );

    return [csvHeaders, ...csvRows].join('\n');
  }

  // Schedule report generation
  static async scheduleReport(
    reportType: string,
    filters: ReportFilter,
    schedule: 'daily' | 'weekly' | 'monthly',
    recipients: string[]
  ): Promise<{ scheduledId: string; nextRun: Date }> {
    // Implementation would integrate with a job scheduler
    const scheduleMap = {
      daily: 24 * 60 * 60 * 1000,
      weekly: 7 * 24 * 60 * 60 * 1000,
      monthly: 30 * 24 * 60 * 60 * 1000
    };

    const nextRun = new Date(Date.now() + scheduleMap[schedule]);
    
    return {
      scheduledId: `scheduled-${reportType}-${Date.now()}`,
      nextRun
    };
  }

  // Get available report types
  static getAvailableReportTypes(): Array<{
    id: string;
    name: string;
    description: string;
    category: string;
    filters: string[];
  }> {
    return [
      {
        id: 'user-activity',
        name: 'User Activity Report',
        description: 'User engagement and activity metrics',
        category: 'Analytics',
        filters: ['dateRange', 'departmentId']
      },
      {
        id: 'conversation-analytics',
        name: 'Conversation Analytics',
        description: 'Chat patterns and engagement analysis',
        category: 'Analytics',
        filters: ['dateRange', 'departmentId']
      },
      {
        id: 'security-compliance',
        name: 'Security & Compliance',
        description: 'Security incidents and compliance metrics',
        category: 'Security',
        filters: ['dateRange']
      },
      {
        id: 'policy-engagement',
        name: 'Policy Engagement',
        description: 'Policy document usage and engagement',
        category: 'Compliance',
        filters: ['dateRange']
      },
      {
        id: 'department-performance',
        name: 'Department Performance',
        description: 'Cross-department usage analysis',
        category: 'Operational',
        filters: ['dateRange']
      },
      {
        id: 'system-performance',
        name: 'System Performance',
        description: 'Technical performance and health metrics',
        category: 'Operational',
        filters: ['dateRange']
      }
    ];
  }
}