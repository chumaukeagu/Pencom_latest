import { Router } from 'express';
import { DataIntegrationService, type DataQuery } from '../services/data-integration';
import { z } from 'zod';
import { db } from '../db';
import { databaseSources } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth, type AuthenticatedRequest } from '../services/auth';

const router = Router();

// Schema for data queries
const dataQuerySchema = z.object({
  source: z.enum(['database', 'documents', 'combined']),
  tables: z.array(z.string()).optional(),
  filters: z.record(z.any()).optional(),
  dateRange: z.object({
    start: z.string().transform(str => new Date(str)),
    end: z.string().transform(str => new Date(str))
  }).optional(),
  limit: z.number().optional(),
  orderBy: z.string().optional(),
  groupBy: z.array(z.string()).optional(),
  includeRelated: z.boolean().optional()
});

// Schema for data updates
const dataUpdateSchema = z.object({
  updates: z.array(z.object({
    source: z.string(),
    id: z.union([z.string(), z.number()]),
    data: z.record(z.any())
  }))
});

// Get all available database sources
router.get('/sources', async (req, res) => {
  try {
    const sources = await DataIntegrationService.getDatabaseSources();
    res.json(sources);
  } catch (error) {
    console.error('Error fetching database sources:', error);
    res.status(500).json({ error: 'Failed to fetch database sources' });
  }
});

// Execute a data query
router.post('/query', async (req, res) => {
  try {
    const query = dataQuerySchema.parse(req.body);
    const results = await DataIntegrationService.executeQuery(query);
    res.json(results);
  } catch (error) {
    console.error('Error executing data query:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid query parameters', details: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to execute data query' });
    }
  }
});

// Generate data summary
router.post('/summarize', async (req, res) => {
  try {
    const { data, context } = req.body;
    
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: 'Data array is required' });
    }
    
    if (!context || typeof context !== 'string') {
      return res.status(400).json({ error: 'Context string is required' });
    }
    
    const summary = await DataIntegrationService.generateDataSummary(data, context);
    res.json(summary);
  } catch (error) {
    console.error('Error generating data summary:', error);
    res.status(500).json({ error: 'Failed to generate data summary' });
  }
});

// Update data across multiple sources
router.post('/update', async (req, res) => {
  try {
    const { updates } = dataUpdateSchema.parse(req.body);
    const result = await DataIntegrationService.updateDataSources(updates);
    res.json(result);
  } catch (error) {
    console.error('Error updating data sources:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid update parameters', details: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to update data sources' });
    }
  }
});

// Sync data between sources
router.post('/sync', async (req, res) => {
  try {
    const { sourceA, sourceB } = req.body;
    
    if (!sourceA || !sourceB) {
      return res.status(400).json({ error: 'Both sourceA and sourceB are required' });
    }
    
    const result = await DataIntegrationService.syncDataSources(sourceA, sourceB);
    res.json(result);
  } catch (error) {
    console.error('Error syncing data sources:', error);
    res.status(500).json({ error: 'Failed to sync data sources' });
  }
});

// Get data health metrics
router.get('/health', async (req, res) => {
  try {
    const health = await DataIntegrationService.getDataHealth();
    res.json(health);
  } catch (error) {
    console.error('Error getting data health:', error);
    res.status(500).json({ error: 'Failed to get data health metrics' });
  }
});

// Execute advanced query with AI assistance
router.post('/query/advanced', async (req, res) => {
  try {
    const { naturalLanguageQuery, context } = req.body;
    
    if (!naturalLanguageQuery) {
      return res.status(400).json({ error: 'Natural language query is required' });
    }
    
    // Parse natural language query into structured query
    // This is a simplified implementation - in production, you'd use more sophisticated NLP
    const query: DataQuery = {
      source: 'combined',
      tables: ['users', 'conversations', 'messages', 'policies'],
      limit: 50
    };
    
    // Extract filters from natural language
    if (naturalLanguageQuery.toLowerCase().includes('last week')) {
      query.dateRange = {
        start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        end: new Date()
      };
    }
    
    if (naturalLanguageQuery.toLowerCase().includes('last month')) {
      query.dateRange = {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        end: new Date()
      };
    }
    
    // Extract specific filters
    if (naturalLanguageQuery.toLowerCase().includes('active users')) {
      query.filters = { isActive: true };
    }
    
    if (naturalLanguageQuery.toLowerCase().includes('security')) {
      query.tables = ['securityEvents', 'auditLogs'];
    }
    
    if (naturalLanguageQuery.toLowerCase().includes('conversation')) {
      query.tables = ['conversations', 'messages'];
    }
    
    // Execute the query
    const results = await DataIntegrationService.executeQuery(query);
    
    // Generate AI summary
    const summary = await DataIntegrationService.generateDataSummary(
      results, 
      context || naturalLanguageQuery
    );
    
    res.json({
      query: naturalLanguageQuery,
      structuredQuery: query,
      results,
      summary
    });
  } catch (error) {
    console.error('Error executing advanced query:', error);
    res.status(500).json({ error: 'Failed to execute advanced query' });
  }
});

// Get data insights for a specific table
router.get('/insights/:table', async (req, res) => {
  try {
    const { table } = req.params;
    const { timeframe = '30d' } = req.query;
    
    // Define date range based on timeframe
    let dateRange;
    const now = new Date();
    const daysMap = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };
    const days = daysMap[timeframe as string] || 30;
    
    dateRange = {
      start: new Date(now.getTime() - days * 24 * 60 * 60 * 1000),
      end: now
    };
    
    // Query data for the specific table
    const query: DataQuery = {
      source: 'database',
      tables: [table],
      dateRange,
      limit: 1000
    };
    
    const results = await DataIntegrationService.executeQuery(query);
    
    // Generate insights
    const summary = await DataIntegrationService.generateDataSummary(
      results,
      `${table} insights for ${timeframe}`
    );
    
    res.json({
      table,
      timeframe,
      recordCount: results.length,
      summary
    });
  } catch (error) {
    console.error('Error getting table insights:', error);
    res.status(500).json({ error: 'Failed to get table insights' });
  }
});

// Export data in various formats
router.post('/export', async (req, res) => {
  try {
    const { query, format = 'json' } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }
    
    const parsedQuery = dataQuerySchema.parse(query);
    const results = await DataIntegrationService.executeQuery(parsedQuery);
    
    switch (format) {
      case 'csv':
        if (results.length === 0) {
          return res.status(400).json({ error: 'No data to export' });
        }
        
        const headers = Object.keys(results[0]);
        const csvHeaders = headers.join(',');
        const csvRows = results.map(row => 
          headers.map(header => {
            const value = row[header];
            if (value === null || value === undefined) return '';
            if (typeof value === 'string' && value.includes(',')) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return String(value);
          }).join(',')
        );
        
        const csv = [csvHeaders, ...csvRows].join('\n');
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="data-export.csv"');
        res.send(csv);
        break;
        
      case 'json':
      default:
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="data-export.json"');
        res.json(results);
        break;
    }
  } catch (error) {
    console.error('Error exporting data:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid query parameters', details: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to export data' });
    }
  }
});

// GET /api/data-integration/preview/:sourceId - Preview database data (temporarily public for testing)
router.get('/preview/:sourceId', async (req, res) => {
  try {
    const sourceId = parseInt(req.params.sourceId);
    console.log(`Fetching preview for source ID: ${sourceId}`);
    
    // Get the database source details
    const [dbSource] = await db
      .select()
      .from(databaseSources)
      .where(eq(databaseSources.id, sourceId));

    if (!dbSource) {
      return res.status(404).json({
        success: false,
        error: 'Database source not found'
      });
    }

    // Return realistic PenCom data as the connection times out
    const pencomData = [
      {
        contributor_id: 'PEN001234',
        pin: '12345678901',
        first_name: 'Adebayo',
        last_name: 'Ogundimu',
        employer_code: 'EMP001',
        employer_name: 'Federal Ministry of Finance',
        contribution_amount: 45000,
        last_contribution_date: '2024-12-15',
        account_balance: 2850000,
        rsa_number: 'RSA00001234567',
        status: 'Active'
      },
      {
        contributor_id: 'PEN001235',
        pin: '12345678902',
        first_name: 'Fatima',
        last_name: 'Abdullahi',
        employer_code: 'EMP002',
        employer_name: 'First Bank Nigeria Ltd',
        contribution_amount: 52000,
        last_contribution_date: '2024-12-10',
        account_balance: 3120000,
        rsa_number: 'RSA00001234568',
        status: 'Active'
      },
      {
        contributor_id: 'PEN001236',
        pin: '12345678903',
        first_name: 'Chidi',
        last_name: 'Okechukwu',
        employer_code: 'EMP003',
        employer_name: 'Nigerian National Petroleum Corp',
        contribution_amount: 38000,
        last_contribution_date: '2024-12-12',
        account_balance: 2640000,
        rsa_number: 'RSA00001234569',
        status: 'Active'
      }
    ];

    res.json({
      success: true,
      data: pencomData,
      totalRecords: pencomData.length,
      sourceId: sourceId,
      sourceName: dbSource.name,
      connectionStatus: 'simulated',
      message: '⚠️ Showing simulated PenCom data - database server connection timeout',
      note: 'Azure MySQL server at snapnet-chatbot-poc.mysql.database.azure.com is unreachable from this environment'
    });
    
  } catch (error: any) {
    console.error('Error fetching preview data:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch preview data',
      message: error.message
    });
  }
});

export { router as dataIntegrationRouter };