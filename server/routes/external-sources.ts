import { Router } from 'express';
import { storage } from '../storage';
import { adminOnlyMiddleware, type AuthenticatedRequest } from '../middleware/admin-only';
import { db } from '../db';
import { externalSources as externalSourcesTable } from '@shared/schema';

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
    description: 'National Pension Commission official website with regulatory information and guidelines',
    category: 'Regulatory',
    isActive: true,
    searchKeywords: ['pension', 'regulation', 'compliance', 'retirement', 'RSA', 'PFA', 'contributions'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'cbn-guidelines',
    name: 'Central Bank of Nigeria',
    url: 'https://www.cbn.gov.ng',
    description: 'CBN monetary policy, banking regulations, and pension fund investment guidelines',
    category: 'Financial',
    isActive: true,
    searchKeywords: ['monetary', 'banking', 'financial', 'policy', 'investment', 'pension funds'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'firs-tax',
    name: 'Federal Inland Revenue Service',
    url: 'https://www.firs.gov.ng',
    description: 'Tax regulations, pension contribution tax relief, and compliance information',
    category: 'Tax',
    isActive: true,
    searchKeywords: ['tax', 'revenue', 'compliance', 'vat', 'pension tax', 'deductions', 'reliefs'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'naicom-insurance',
    name: 'National Insurance Commission',
    url: 'https://www.naicom.gov.ng',
    description: 'Insurance regulations, pension insurance guidelines, and annuity products information',
    category: 'Insurance',
    isActive: true,
    searchKeywords: ['insurance', 'pension', 'life', 'annuity', 'coverage', 'group life', 'retirement'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'ministry-labour',
    name: 'Ministry of Labour and Employment',
    url: 'https://www.labour.gov.ng',
    description: 'Labour laws, employment regulations, and workers pension rights information',
    category: 'Government',
    isActive: true,
    searchKeywords: ['labour', 'employment', 'workers', 'pension rights', 'social security'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'budget-planning',
    name: 'Budget Office of the Federation',
    url: 'https://www.budgetoffice.gov.ng',
    description: 'Federal budget information, pension allocation, and public sector financial data',
    category: 'Government',
    isActive: true,
    searchKeywords: ['budget', 'allocation', 'pension', 'public sector', 'government spending'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'sec-nigeria',
    name: 'Securities and Exchange Commission',
    url: 'https://www.sec.gov.ng',
    description: 'Capital market regulations, pension fund investment rules, and securities guidelines',
    category: 'Financial',
    isActive: true,
    searchKeywords: ['securities', 'capital market', 'investment', 'pension funds', 'portfolio management'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'ipa-nigeria',
    name: 'Investment and Pension Act Portal',
    url: 'https://www.ipa.gov.ng',
    description: 'Comprehensive pension legislation, investment guidelines, and regulatory updates',
    category: 'Legal',
    isActive: true,
    searchKeywords: ['pension act', 'investment', 'legislation', 'regulatory', 'legal framework'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'efcc-pension',
    name: 'EFCC Pension Fraud Unit',
    url: 'https://www.efccnigeria.org',
    description: 'Economic and Financial Crimes Commission pension fraud prevention and recovery information',
    category: 'Regulatory',
    isActive: true,
    searchKeywords: ['fraud', 'corruption', 'pension crime', 'recovery', 'financial crimes', 'EFCC'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'world-bank-pensions',
    name: 'World Bank Pension Database',
    url: 'https://www.worldbank.org/en/topic/socialprotection',
    description: 'International pension best practices, reform guidelines, and global pension data',
    category: 'International',
    isActive: true,
    searchKeywords: ['world bank', 'international', 'pension reform', 'best practices', 'global standards'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'ilo-pensions',
    name: 'ILO Social Security Standards',
    url: 'https://www.ilo.org/secsoc/lang--en/index.htm',
    description: 'International Labour Organization social security and pension standards and conventions',
    category: 'International',
    isActive: true,
    searchKeywords: ['ILO', 'international labour', 'social security', 'conventions', 'standards'],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'african-pensions',
    name: 'African Pension Regulators Association',
    url: 'https://www.africanpensions.org',
    description: 'Pan-African pension regulatory frameworks, best practices, and regional cooperation',
    category: 'Regional',
    isActive: true,
    searchKeywords: ['Africa', 'regional', 'pension regulators', 'cooperation', 'frameworks'],
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

/**
 * Get all external data sources
 */
router.get('/', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    // Fetch external sources from the database
    const sources = await db.select().from(externalSourcesTable);
    
    // If no sources in database, return the in-memory fallback
    if (sources.length === 0) {
      res.json(externalSources);
      return;
    }
    
    res.json(sources);
  } catch (error) {
    console.error('Error fetching external sources:', error);
    res.status(500).json({ 
      message: 'Failed to fetch external sources', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Search external data sources
 */
router.get('/search', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { query, category } = req.query;
    
    // Mock search results for testing purposes
    const mockResults = [
      {
        source: 'PenCom Official',
        title: 'Pension Contribution Guidelines 2024',
        content: 'Updated guidelines for pension contributions including new RSA requirements and PFA compliance standards. All employees must contribute 8% of monthly emoluments while employers contribute 10%. Recent changes include enhanced digital platform integration and improved beneficiary verification processes.',
        url: 'https://www.pencom.gov.ng/guidelines/2024',
        relevance: 0.95,
        lastUpdated: '2024-01-15'
      },
      {
        source: 'Central Bank of Nigeria',
        title: 'Pension Fund Investment Regulations',
        content: 'CBN guidelines on pension fund investments including approved asset classes, risk management requirements, and portfolio diversification standards. Maximum exposure limits for different asset categories and reporting requirements for pension fund administrators.',
        url: 'https://www.cbn.gov.ng/pension-investments',
        relevance: 0.88,
        lastUpdated: '2024-01-10'
      },
      {
        source: 'FIRS Tax Guidelines',
        title: 'Pension Tax Relief and Benefits',
        content: 'Federal Inland Revenue Service guidelines on tax relief for pension contributions, retirement benefits taxation, and compliance requirements for pension fund administrators. Includes recent updates on voluntary contribution tax benefits.',
        url: 'https://www.firs.gov.ng/pension-tax',
        relevance: 0.82,
        lastUpdated: '2024-01-08'
      },
      {
        source: 'NAICOM Insurance Guidelines',
        title: 'Group Life Insurance for Pension Contributors',
        content: 'National Insurance Commission regulations on mandatory group life insurance for pension contributors. Coverage requirements, premium guidelines, and claims processing procedures for pension-related insurance products.',
        url: 'https://www.naicom.gov.ng/group-life-pension',
        relevance: 0.75,
        lastUpdated: '2024-01-05'
      }
    ];
    
    // Filter by category if provided
    let filteredResults = mockResults;
    if (category && typeof category === 'string') {
      filteredResults = mockResults.filter(result => 
        result.source.toLowerCase().includes(category.toLowerCase())
      );
    }
    
    // Filter by query if provided
    if (query && typeof query === 'string') {
      filteredResults = filteredResults.filter(result =>
        result.title.toLowerCase().includes(query.toLowerCase()) ||
        result.content.toLowerCase().includes(query.toLowerCase())
      );
    }
    
    res.json(filteredResults);
  } catch (error) {
    console.error('Error searching external sources:', error);
    res.status(500).json({ 
      message: 'Failed to search external sources', 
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



export default router;