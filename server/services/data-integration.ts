import { db } from "../db";
import { 
  users, conversations, messages, policies, departments, 
  securityEvents, auditLogs, performanceMetrics, integrations, workflows,
  workflowSteps, workflowExecutions, systemHealth, notifications, userSessions
} from "@shared/schema";
import { eq, and, count, desc, asc, sql, between, gte, lte, like, or, ne } from "drizzle-orm";
import { EnterpriseAIService } from "./enterprise-ai";

export interface DataQuery {
  source: 'database' | 'documents' | 'combined';
  tables?: string[];
  filters?: Record<string, any>;
  dateRange?: {
    start: Date;
    end: Date;
  };
  limit?: number;
  orderBy?: string;
  groupBy?: string[];
  includeRelated?: boolean;
}

export interface DataSummary {
  id: string;
  title: string;
  description: string;
  source: string;
  dataPoints: number;
  keyInsights: string[];
  trends: {
    metric: string;
    direction: 'up' | 'down' | 'stable';
    percentage: number;
  }[];
  recommendations: string[];
  lastUpdated: Date;
  metadata: Record<string, any>;
}

export interface DatabaseSource {
  table: string;
  description: string;
  fields: string[];
  recordCount: number;
  lastUpdated: Date;
}

export class DataIntegrationService {
  // Get all available database sources
  static async getDatabaseSources(): Promise<DatabaseSource[]> {
    const sources: DatabaseSource[] = [];
    
    // Get counts and metadata for each table
    const userCount = await db.select({ count: count() }).from(users);
    const conversationCount = await db.select({ count: count() }).from(conversations);
    const messageCount = await db.select({ count: count() }).from(messages);
    const policyCount = await db.select({ count: count() }).from(policies);
    const departmentCount = await db.select({ count: count() }).from(departments);
    const securityEventCount = await db.select({ count: count() }).from(securityEvents);
    const auditLogCount = await db.select({ count: count() }).from(auditLogs);
    const performanceMetricCount = await db.select({ count: count() }).from(performanceMetrics);
    const integrationCount = await db.select({ count: count() }).from(integrations);
    const workflowCount = await db.select({ count: count() }).from(workflows);

    sources.push(
      {
        table: 'users',
        description: 'User accounts and profiles',
        fields: ['id', 'email', 'firstName', 'lastName', 'departmentId', 'roleId', 'isActive', 'lastLoginAt'],
        recordCount: userCount[0]?.count || 0,
        lastUpdated: new Date()
      },
      {
        table: 'conversations',
        description: 'Chat conversations and sessions',
        fields: ['id', 'title', 'userId', 'departmentId', 'createdAt', 'updatedAt'],
        recordCount: conversationCount[0]?.count || 0,
        lastUpdated: new Date()
      },
      {
        table: 'messages',
        description: 'Individual chat messages',
        fields: ['id', 'conversationId', 'role', 'content', 'createdAt'],
        recordCount: messageCount[0]?.count || 0,
        lastUpdated: new Date()
      },
      {
        table: 'policies',
        description: 'Policy documents and content',
        fields: ['id', 'title', 'content', 'category', 'fileSize', 'uploadedAt'],
        recordCount: policyCount[0]?.count || 0,
        lastUpdated: new Date()
      },
      {
        table: 'departments',
        description: 'Organizational departments',
        fields: ['id', 'name', 'code', 'description', 'headId'],
        recordCount: departmentCount[0]?.count || 0,
        lastUpdated: new Date()
      },
      {
        table: 'securityEvents',
        description: 'Security incidents and events',
        fields: ['id', 'eventType', 'severity', 'source', 'userId', 'resolved', 'createdAt'],
        recordCount: securityEventCount[0]?.count || 0,
        lastUpdated: new Date()
      },
      {
        table: 'auditLogs',
        description: 'System audit trail',
        fields: ['id', 'userId', 'action', 'resource', 'details', 'timestamp'],
        recordCount: auditLogCount[0]?.count || 0,
        lastUpdated: new Date()
      },
      {
        table: 'performanceMetrics',
        description: 'System performance data',
        fields: ['id', 'metricType', 'value', 'unit', 'timestamp', 'tags'],
        recordCount: performanceMetricCount[0]?.count || 0,
        lastUpdated: new Date()
      },
      {
        table: 'integrations',
        description: 'External system integrations',
        fields: ['id', 'name', 'type', 'status', 'config', 'createdAt'],
        recordCount: integrationCount[0]?.count || 0,
        lastUpdated: new Date()
      },
      {
        table: 'workflows',
        description: 'Business process workflows',
        fields: ['id', 'name', 'description', 'status', 'createdAt', 'updatedAt'],
        recordCount: workflowCount[0]?.count || 0,
        lastUpdated: new Date()
      }
    );

    return sources;
  }

  // Execute complex database queries
  static async executeQuery(query: DataQuery): Promise<any[]> {
    const { source, tables, filters, dateRange, limit, orderBy, includeRelated } = query;
    
    let results: any[] = [];
    
    switch (source) {
      case 'database':
        results = await this.executeDatabaseQuery(query);
        break;
      case 'documents':
        results = await this.executeDocumentQuery(query);
        break;
      case 'combined':
        const dbResults = await this.executeDatabaseQuery(query);
        const docResults = await this.executeDocumentQuery(query);
        results = [...dbResults, ...docResults];
        break;
    }
    
    return results;
  }

  // Execute database-specific queries
  private static async executeDatabaseQuery(query: DataQuery): Promise<any[]> {
    const { tables, filters, dateRange, limit = 100, orderBy } = query;
    
    if (!tables || tables.length === 0) {
      return [];
    }
    
    let results: any[] = [];
    
    for (const table of tables) {
      switch (table) {
        case 'users':
          let userQuery = db.select().from(users);
          
          if (filters?.departmentId) {
            userQuery = userQuery.where(eq(users.departmentId, filters.departmentId));
          }
          if (filters?.isActive !== undefined) {
            userQuery = userQuery.where(eq(users.isActive, filters.isActive));
          }
          if (dateRange) {
            userQuery = userQuery.where(
              and(
                gte(users.lastLoginAt, dateRange.start),
                lte(users.lastLoginAt, dateRange.end)
              )
            );
          }
          
          userQuery = userQuery.limit(limit);
          if (orderBy) {
            userQuery = userQuery.orderBy(desc(users.lastLoginAt));
          }
          
          const users_results = await userQuery;
          results.push(...users_results.map(u => ({ ...u, _source: 'users' })));
          break;
          
        case 'conversations':
          let convQuery = db.select().from(conversations);
          
          if (filters?.userId) {
            convQuery = convQuery.where(eq(conversations.userId, filters.userId));
          }
          if (filters?.departmentId) {
            convQuery = convQuery.where(eq(conversations.departmentId, filters.departmentId));
          }
          if (dateRange) {
            convQuery = convQuery.where(
              and(
                gte(conversations.createdAt, dateRange.start),
                lte(conversations.createdAt, dateRange.end)
              )
            );
          }
          
          convQuery = convQuery.limit(limit);
          if (orderBy) {
            convQuery = convQuery.orderBy(desc(conversations.createdAt));
          }
          
          const conv_results = await convQuery;
          results.push(...conv_results.map(c => ({ ...c, _source: 'conversations' })));
          break;
          
        case 'messages':
          let msgQuery = db.select().from(messages);
          
          if (filters?.conversationId) {
            msgQuery = msgQuery.where(eq(messages.conversationId, filters.conversationId));
          }
          if (filters?.role) {
            msgQuery = msgQuery.where(eq(messages.role, filters.role));
          }
          if (dateRange) {
            msgQuery = msgQuery.where(
              and(
                gte(messages.createdAt, dateRange.start),
                lte(messages.createdAt, dateRange.end)
              )
            );
          }
          
          msgQuery = msgQuery.limit(limit);
          if (orderBy) {
            msgQuery = msgQuery.orderBy(desc(messages.createdAt));
          }
          
          const msg_results = await msgQuery;
          results.push(...msg_results.map(m => ({ ...m, _source: 'messages' })));
          break;
          
        case 'policies':
          let policyQuery = db.select().from(policies);
          
          if (filters?.category) {
            policyQuery = policyQuery.where(eq(policies.category, filters.category));
          }
          if (filters?.search) {
            policyQuery = policyQuery.where(
              or(
                like(policies.title, `%${filters.search}%`),
                like(policies.content, `%${filters.search}%`)
              )
            );
          }
          if (dateRange) {
            policyQuery = policyQuery.where(
              and(
                gte(policies.uploadedAt, dateRange.start),
                lte(policies.uploadedAt, dateRange.end)
              )
            );
          }
          
          policyQuery = policyQuery.limit(limit);
          if (orderBy) {
            policyQuery = policyQuery.orderBy(desc(policies.uploadedAt));
          }
          
          const policy_results = await policyQuery;
          results.push(...policy_results.map(p => ({ ...p, _source: 'policies' })));
          break;
          
        case 'securityEvents':
          let secQuery = db.select().from(securityEvents);
          
          if (filters?.severity) {
            secQuery = secQuery.where(eq(securityEvents.severity, filters.severity));
          }
          if (filters?.resolved !== undefined) {
            secQuery = secQuery.where(eq(securityEvents.resolved, filters.resolved));
          }
          if (dateRange) {
            secQuery = secQuery.where(
              and(
                gte(securityEvents.createdAt, dateRange.start),
                lte(securityEvents.createdAt, dateRange.end)
              )
            );
          }
          
          secQuery = secQuery.limit(limit);
          if (orderBy) {
            secQuery = secQuery.orderBy(desc(securityEvents.createdAt));
          }
          
          const sec_results = await secQuery;
          results.push(...sec_results.map(s => ({ ...s, _source: 'securityEvents' })));
          break;
      }
    }
    
    return results;
  }

  // Execute document-specific queries
  private static async executeDocumentQuery(query: DataQuery): Promise<any[]> {
    const { filters, dateRange, limit = 50 } = query;
    
    let docQuery = db.select().from(policies);
    
    if (filters?.category) {
      docQuery = docQuery.where(eq(policies.category, filters.category));
    }
    if (filters?.search) {
      docQuery = docQuery.where(
        or(
          like(policies.title, `%${filters.search}%`),
          like(policies.content, `%${filters.search}%`)
        )
      );
    }
    if (dateRange) {
      docQuery = docQuery.where(
        and(
          gte(policies.uploadedAt, dateRange.start),
          lte(policies.uploadedAt, dateRange.end)
        )
      );
    }
    
    docQuery = docQuery.limit(limit);
    docQuery = docQuery.orderBy(desc(policies.uploadedAt));
    
    const documents = await docQuery;
    return documents.map(doc => ({ ...doc, _source: 'documents' }));
  }

  // Generate intelligent data summaries
  static async generateDataSummary(data: any[], context: string): Promise<DataSummary> {
    const dataPoints = data.length;
    const sources = [...new Set(data.map(item => item._source))];
    
    // Analyze data patterns
    const trends = this.analyzeTrends(data);
    const keyInsights = this.extractKeyInsights(data);
    
    // Generate AI-powered summary
    const aiSummary = await this.generateAISummary(data, context);
    
    return {
      id: `summary-${Date.now()}`,
      title: `Data Summary: ${context}`,
      description: `Analysis of ${dataPoints} data points from ${sources.join(', ')}`,
      source: sources.join(', '),
      dataPoints,
      keyInsights: [...keyInsights, ...aiSummary.insights],
      trends,
      recommendations: aiSummary.recommendations,
      lastUpdated: new Date(),
      metadata: {
        sources,
        analysisType: 'comprehensive',
        confidence: aiSummary.confidence || 0.85
      }
    };
  }

  // Analyze trends in data
  private static analyzeTrends(data: any[]): Array<{
    metric: string;
    direction: 'up' | 'down' | 'stable';
    percentage: number;
  }> {
    const trends = [];
    
    // Analyze temporal patterns
    const timeBasedData = data.filter(item => item.createdAt || item.timestamp);
    if (timeBasedData.length > 1) {
      const sorted = timeBasedData.sort((a, b) => 
        new Date(a.createdAt || a.timestamp).getTime() - 
        new Date(b.createdAt || b.timestamp).getTime()
      );
      
      const firstHalf = sorted.slice(0, Math.floor(sorted.length / 2));
      const secondHalf = sorted.slice(Math.floor(sorted.length / 2));
      
      const change = ((secondHalf.length - firstHalf.length) / firstHalf.length) * 100;
      
      trends.push({
        metric: 'Activity Volume',
        direction: change > 5 ? 'up' : change < -5 ? 'down' : 'stable',
        percentage: Math.abs(change)
      });
    }
    
    // Analyze by source
    const sourceCounts = data.reduce((acc, item) => {
      acc[item._source] = (acc[item._source] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const dominantSource = Object.entries(sourceCounts)
      .sort(([,a], [,b]) => b - a)[0];
    
    if (dominantSource) {
      const dominantPercentage = (dominantSource[1] / data.length) * 100;
      trends.push({
        metric: `${dominantSource[0]} Dominance`,
        direction: dominantPercentage > 50 ? 'up' : 'stable',
        percentage: dominantPercentage
      });
    }
    
    return trends;
  }

  // Extract key insights from data
  private static extractKeyInsights(data: any[]): string[] {
    const insights = [];
    
    // Source distribution
    const sources = data.reduce((acc, item) => {
      acc[item._source] = (acc[item._source] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const totalSources = Object.keys(sources).length;
    const mostActiveSource = Object.entries(sources)
      .sort(([,a], [,b]) => b - a)[0];
    
    if (mostActiveSource) {
      insights.push(`Most active data source: ${mostActiveSource[0]} (${mostActiveSource[1]} records)`);
    }
    
    if (totalSources > 1) {
      insights.push(`Data spans ${totalSources} different sources`);
    }
    
    // Time-based insights
    const timeBasedData = data.filter(item => item.createdAt || item.timestamp);
    if (timeBasedData.length > 0) {
      const dates = timeBasedData.map(item => 
        new Date(item.createdAt || item.timestamp)
      );
      const earliest = new Date(Math.min(...dates.map(d => d.getTime())));
      const latest = new Date(Math.max(...dates.map(d => d.getTime())));
      
      const daysDiff = Math.ceil((latest.getTime() - earliest.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff > 0) {
        insights.push(`Data spans ${daysDiff} days from ${earliest.toLocaleDateString()} to ${latest.toLocaleDateString()}`);
      }
    }
    
    // Content-based insights
    const contentItems = data.filter(item => item.content || item.title);
    if (contentItems.length > 0) {
      insights.push(`${contentItems.length} items contain searchable content`);
    }
    
    return insights;
  }

  // Generate AI-powered summary
  private static async generateAISummary(data: any[], context: string): Promise<{
    insights: string[];
    recommendations: string[];
    confidence: number;
  }> {
    try {
      const sampleData = data.slice(0, 10); // Use sample to avoid token limits
      const prompt = `
        Analyze this data sample and provide insights:
        Context: ${context}
        Data: ${JSON.stringify(sampleData, null, 2)}
        Total records: ${data.length}
        
        Provide a JSON response with:
        1. Key insights (3-5 bullet points)
        2. Actionable recommendations (3-5 bullet points)
        3. Confidence level (0-1)
      `;
      
      const response = await EnterpriseAIService.interpretQuery(
        prompt,
        { userId: 'system', departmentId: 1, roleId: 1, securityClearance: 'admin', permissions: ['admin'] },
        'data-analysis'
      );
      
      // Parse AI response
      const parsed = typeof response.response === 'string' 
        ? JSON.parse(response.response) 
        : response.response;
      
      return {
        insights: parsed.insights || [],
        recommendations: parsed.recommendations || [],
        confidence: parsed.confidence || 0.7
      };
    } catch (error) {
      console.error('AI summary generation failed:', error);
      return {
        insights: ['Unable to generate AI insights'],
        recommendations: ['Review data quality and structure'],
        confidence: 0.5
      };
    }
  }

  // Update data across multiple sources
  static async updateDataSources(updates: Array<{
    source: string;
    id: string | number;
    data: Record<string, any>;
  }>): Promise<{ success: boolean; updated: number; errors: string[] }> {
    const errors: string[] = [];
    let updated = 0;
    
    for (const update of updates) {
      try {
        switch (update.source) {
          case 'users':
            await db.update(users)
              .set(update.data)
              .where(eq(users.id, update.id as string));
            updated++;
            break;
            
          case 'conversations':
            await db.update(conversations)
              .set(update.data)
              .where(eq(conversations.id, update.id as number));
            updated++;
            break;
            
          case 'policies':
            await db.update(policies)
              .set(update.data)
              .where(eq(policies.id, update.id as number));
            updated++;
            break;
            
          case 'departments':
            await db.update(departments)
              .set(update.data)
              .where(eq(departments.id, update.id as number));
            updated++;
            break;
            
          default:
            errors.push(`Unsupported source: ${update.source}`);
        }
      } catch (error) {
        errors.push(`Failed to update ${update.source}:${update.id} - ${error.message}`);
      }
    }
    
    return {
      success: errors.length === 0,
      updated,
      errors
    };
  }

  // Sync data between sources
  static async syncDataSources(sourceA: string, sourceB: string): Promise<{
    success: boolean;
    synced: number;
    conflicts: Array<{ id: string; field: string; valueA: any; valueB: any }>;
  }> {
    const conflicts = [];
    let synced = 0;
    
    // This is a simplified sync implementation
    // In a real system, you'd implement more sophisticated conflict resolution
    
    try {
      // Example: Sync user data with conversation data
      if (sourceA === 'users' && sourceB === 'conversations') {
        const usersData = await db.select().from(users);
        const conversationsData = await db.select().from(conversations);
        
        for (const user of usersData) {
          const userConversations = conversationsData.filter(c => c.userId === user.id);
          
          if (userConversations.length > 0) {
            // Update user's last activity based on conversations
            const lastConversation = userConversations
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
            
            if (user.lastLoginAt < lastConversation.createdAt) {
              await db.update(users)
                .set({ lastLoginAt: lastConversation.createdAt })
                .where(eq(users.id, user.id));
              synced++;
            }
          }
        }
      }
      
      return { success: true, synced, conflicts };
    } catch (error) {
      return { success: false, synced, conflicts: [{ id: 'sync-error', field: 'general', valueA: error.message, valueB: null }] };
    }
  }

  // Get data health metrics
  static async getDataHealth(): Promise<{
    sources: Array<{ name: string; health: 'healthy' | 'warning' | 'critical'; issues: string[] }>;
    overallHealth: 'healthy' | 'warning' | 'critical';
  }> {
    const sources = [];
    
    // Check each data source
    const dbSources = await this.getDatabaseSources();
    
    for (const source of dbSources) {
      const issues = [];
      let health: 'healthy' | 'warning' | 'critical' = 'healthy';
      
      // Check record count
      if (source.recordCount === 0) {
        issues.push('No records found');
        health = 'warning';
      }
      
      // Check last updated (if older than 7 days, it's a warning)
      const daysSinceUpdate = Math.floor(
        (new Date().getTime() - source.lastUpdated.getTime()) / (1000 * 60 * 60 * 24)
      );
      
      if (daysSinceUpdate > 7) {
        issues.push(`Data not updated for ${daysSinceUpdate} days`);
        health = daysSinceUpdate > 30 ? 'critical' : 'warning';
      }
      
      sources.push({
        name: source.table,
        health,
        issues
      });
    }
    
    // Determine overall health
    const criticalSources = sources.filter(s => s.health === 'critical').length;
    const warningSources = sources.filter(s => s.health === 'warning').length;
    
    const overallHealth = criticalSources > 0 ? 'critical' : 
                         warningSources > 0 ? 'warning' : 'healthy';
    
    return { sources, overallHealth };
  }
}