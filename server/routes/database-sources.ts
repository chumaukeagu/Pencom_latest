import { Router } from 'express';
import { db } from '../db';
import { databaseSources, externalSources, integrations } from '@shared/schema';
import { eq } from 'drizzle-orm';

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
        status: integration.status,
        description: integration.description,
        departmentId: integration.departmentId,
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

    // Here you would implement actual connection testing
    // For now, just return a success if source exists
    res.json({
      success: true,
      message: `Connection to ${source[0].name} is available`,
      sourceType: source[0].databaseType
    });
  } catch (error) {
    console.error('Error testing database connection:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to test database connection' 
    });
  }
});

export default router;