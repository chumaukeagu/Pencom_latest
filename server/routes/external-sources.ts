import { Router } from 'express';
import { storage } from '../storage';
import { adminOnlyMiddleware, type AuthenticatedRequest } from '../middleware/admin-only';

const router = Router();

interface ExternalDataSource {
  id: string;
  name: string;
  url: string;
  description: string;
  category: string;
  isActive: boolean;
  searchKeywords: string[];
  createdAt: Date;
  updatedAt: Date;
}

// In-memory storage for external sources (replace with database in production)
let externalSources: ExternalDataSource[] = [
  {
    id: 'pencom-official',
    name: 'PenCom Official Website',
    url: 'https://www.pencom.gov.ng',
    description: 'National Pension Commission official website with regulatory information',
    category: 'regulatory',
    isActive: true,
    searchKeywords: ['pension', 'regulation', 'compliance', 'retirement'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'cbn-guidelines',
    name: 'Central Bank of Nigeria',
    url: 'https://www.cbn.gov.ng',
    description: 'CBN monetary policy and financial regulations',
    category: 'financial',
    isActive: true,
    searchKeywords: ['monetary', 'banking', 'financial', 'policy'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'firs-tax',
    name: 'Federal Inland Revenue Service',
    url: 'https://www.firs.gov.ng',
    description: 'Tax regulations and compliance information',
    category: 'tax',
    isActive: true,
    searchKeywords: ['tax', 'revenue', 'compliance', 'vat'],
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

/**
 * Get all external data sources
 */
router.get('/', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    res.json(externalSources);
  } catch (error) {
    console.error('Error fetching external sources:', error);
    res.status(500).json({ 
      message: 'Failed to fetch external sources', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Add new external data source
 */
router.post('/', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, url, description, category, isActive, searchKeywords } = req.body;

    if (!name || !url || !description || !category) {
      return res.status(400).json({ message: 'Name, URL, description, and category are required' });
    }

    const id = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    
    // Check if source already exists
    if (externalSources.find(s => s.id === id)) {
      return res.status(409).json({ message: 'External source with this name already exists' });
    }

    const newSource: ExternalDataSource = {
      id,
      name,
      url,
      description,
      category,
      isActive: isActive !== undefined ? isActive : true,
      searchKeywords: Array.isArray(searchKeywords) ? searchKeywords : 
                     typeof searchKeywords === 'string' ? searchKeywords.split(',').map(k => k.trim()) : [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    externalSources.push(newSource);
    res.status(201).json(newSource);
  } catch (error) {
    console.error('Error adding external source:', error);
    res.status(500).json({ 
      message: 'Failed to add external source', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Update external data source
 */
router.put('/:id', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const sourceIndex = externalSources.findIndex(s => s.id === id);
    if (sourceIndex === -1) {
      return res.status(404).json({ message: 'External source not found' });
    }

    // Update the source
    externalSources[sourceIndex] = {
      ...externalSources[sourceIndex],
      ...updates,
      id, // Prevent ID changes
      updatedAt: new Date()
    };

    res.json(externalSources[sourceIndex]);
  } catch (error) {
    console.error('Error updating external source:', error);
    res.status(500).json({ 
      message: 'Failed to update external source', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Delete external data source
 */
router.delete('/:id', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;

    const sourceIndex = externalSources.findIndex(s => s.id === id);
    if (sourceIndex === -1) {
      return res.status(404).json({ message: 'External source not found' });
    }

    externalSources.splice(sourceIndex, 1);
    res.json({ message: 'External source deleted successfully' });
  } catch (error) {
    console.error('Error deleting external source:', error);
    res.status(500).json({ 
      message: 'Failed to delete external source', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Toggle external data source active status
 */
router.patch('/:id/toggle', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;

    const sourceIndex = externalSources.findIndex(s => s.id === id);
    if (sourceIndex === -1) {
      return res.status(404).json({ message: 'External source not found' });
    }

    externalSources[sourceIndex].isActive = !externalSources[sourceIndex].isActive;
    externalSources[sourceIndex].updatedAt = new Date();

    res.json(externalSources[sourceIndex]);
  } catch (error) {
    console.error('Error toggling external source:', error);
    res.status(500).json({ 
      message: 'Failed to toggle external source', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Search external sources by keywords
 */
router.get('/search', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { q } = req.query;
    
    if (!q || typeof q !== 'string') {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const query = q.toLowerCase();
    const matchingSources = externalSources.filter(source => 
      source.isActive && (
        source.name.toLowerCase().includes(query) ||
        source.description.toLowerCase().includes(query) ||
        source.category.toLowerCase().includes(query) ||
        source.searchKeywords.some(keyword => keyword.toLowerCase().includes(query))
      )
    );

    res.json(matchingSources);
  } catch (error) {
    console.error('Error searching external sources:', error);
    res.status(500).json({ 
      message: 'Failed to search external sources', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

export default router;