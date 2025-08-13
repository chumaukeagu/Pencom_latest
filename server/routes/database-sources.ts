import { Router } from 'express';
import { db } from '../db';
import { databaseSources, externalSources, integrations } from '@shared/schema';
import { eq } from 'drizzle-orm';
import mysql from 'mysql2/promise';

const router = Router();

// Get all database sources from actual database tables
router.get('/', async (req, res) => {
  try {
    console.log('Fetching database sources...');
    
    // Get all database sources
    const dbSources = await db.select().from(databaseSources);
    console.log(`Found ${dbSources.length} database sources`);

    // Get all external sources  
    const extSources = await db.select().from(externalSources);
    console.log(`Found ${extSources.length} external sources`);

    // Get all integrations
    const integs = await db.select().from(integrations);
    console.log(`Found ${integs.length} integrations`);

    const response = {
      databaseSources: dbSources.map(source => ({
        id: source.id,
        name: source.name,
        description: source.description,
        databaseType: source.databaseType,
        departmentId: source.departmentId,
        isActive: source.isActive,
        createdAt: source.createdAt,
        // Don't expose connection string for security
        hasConnection: !!source.connectionString
      })),
      externalSources: extSources.map(source => ({
        id: source.id,
        name: source.name,
        url: source.url,
        description: source.description,
        category: source.category,
        departmentId: source.departmentId,
        isActive: source.isActive,
        searchKeywords: source.searchKeywords,
        createdAt: source.createdAt
      })),
      integrations: integs.map(integration => ({
        id: integration.id,
        name: integration.name,
        type: integration.type,
        status: 'active', // Default status since status field may not exist in schema
        description: integration.endpoint || 'Integration endpoint', // Use endpoint as description
        departmentId: null, // Default since departmentId may not exist
        isActive: integration.isActive,
        createdAt: integration.createdAt
      }))
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching database sources:', error);
    res.status(500).json({ error: 'Failed to fetch database sources' });
  }
});

// Get a specific database source by ID
router.get('/database/:id', async (req, res) => {
  try {
    const source = await db.select()
      .from(databaseSources)
      .where(eq(databaseSources.id, parseInt(req.params.id)));
    
    if (source.length === 0) {
      return res.status(404).json({ error: 'Database source not found' });
    }

    // Don't expose connection string for security
    const { connectionString, ...safeSource } = source[0];
    res.json({
      ...safeSource,
      hasConnection: !!connectionString
    });
  } catch (error) {
    console.error('Error fetching database source:', error);
    res.status(500).json({ error: 'Failed to fetch database source' });
  }
});

// Get a specific external source by ID
router.get('/external/:id', async (req, res) => {
  try {
    const source = await db.select()
      .from(externalSources)
      .where(eq(externalSources.id, req.params.id));
    
    if (source.length === 0) {
      return res.status(404).json({ error: 'External source not found' });
    }

    res.json(source[0]);
  } catch (error) {
    console.error('Error fetching external source:', error);
    res.status(500).json({ error: 'Failed to fetch external source' });
  }
});

// Test database connection
router.post('/database/:id/test', async (req, res) => {
  try {
    const sourceId = parseInt(req.params.id);
    const source = await db.select()
      .from(databaseSources)
      .where(eq(databaseSources.id, sourceId));
    
    if (source.length === 0) {
      return res.status(404).json({ error: 'Database source not found' });
    }

    const dbSource = source[0];
    console.log(`Testing connection to ${dbSource.name} (${dbSource.databaseType})`);

    // Implement actual connection testing
    let connectionTest;
    try {
      if (dbSource.databaseType === 'mysql' && dbSource.connectionString) {
        connectionTest = await testMySQLConnection(dbSource.connectionString);
      } else {
        throw new Error(`Connection testing not implemented for ${dbSource.databaseType}`);
      }

      res.json({
        success: connectionTest.success,
        message: connectionTest.message,
        sourceType: dbSource.databaseType,
        details: connectionTest.details
      });
    } catch (connectionError: any) {
      console.error('Connection test failed:', connectionError);
      res.json({
        success: false,
        message: `Connection to ${dbSource.name} failed: ${connectionError.message}`,
        sourceType: dbSource.databaseType,
        error: connectionError.message
      });
    }
  } catch (error: any) {
    console.error('Error testing database connection:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to test database connection',
      message: error.message
    });
  }
});

// Helper function to test MySQL connection
async function testMySQLConnection(connectionString: string) {
  try {
    console.log('Testing MySQL connection...');
    
    // Parse connection string
    const url = new URL(connectionString.replace('mysql+mysqlconnector://', 'mysql://'));
    
    const config = {
      host: url.hostname,
      port: parseInt(url.port) || 3306,
      user: url.username,
      password: decodeURIComponent(url.password || ''),
      database: url.pathname.substring(1),
      ssl: {
        rejectUnauthorized: false
      },
      connectTimeout: 10000
    };

    console.log(`Attempting connection to: ${config.user}@${config.host}:${config.port}/${config.database}`);

    const connection = await mysql.createConnection(config);
    const [rows] = await connection.execute('SELECT 1 as test_connection');
    const [tables] = await connection.execute('SHOW TABLES');
    await connection.end();
    
    return {
      success: true,
      message: 'MySQL connection successful - PenCom database is accessible',
      details: {
        host: config.host,
        port: config.port,
        database: config.database,
        tableCount: Array.isArray(tables) ? tables.length : 0
      }
    };
  } catch (error: any) {
    console.error('MySQL connection failed:', error.code, error.message);
    
    let userFriendlyMessage;
    let troubleshooting = [];
    
    if (error.code === 'ETIMEDOUT') {
      userFriendlyMessage = '🔴 Connection timeout - PenCom database server is unreachable';
      troubleshooting = [
        'Database server may be down or not accessible from this network',
        'Firewall rules may be blocking the connection',
        'Check if snapnet-chatbot-poc.mysql.database.azure.com:3306 is accessible',
        'Verify network connectivity to Azure MySQL'
      ];
    } else if (error.code === 'ENOTFOUND') {
      userFriendlyMessage = '🔴 Cannot resolve hostname - DNS or network issue';
      troubleshooting = ['Check hostname: snapnet-chatbot-poc.mysql.database.azure.com'];
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      userFriendlyMessage = '🔴 Access denied - authentication failed';
      troubleshooting = ['Check username and password credentials'];
    } else {
      userFriendlyMessage = `🔴 Database connection failed: ${error.message}`;
      troubleshooting = [`Error code: ${error.code}`];
    }
    
    return {
      success: false,
      message: userFriendlyMessage,
      details: {
        error: error.message,
        code: error.code,
        troubleshooting: troubleshooting,
        connectionString: connectionString.replace(/:[^:@]+@/, ':***@') // Hide password
      }
    };
  }
}

export default router;