import { Router } from 'express';
import { DocumentSummarizationService, type SummarizationRequest } from '../services/document-summarization';
import { z } from 'zod';

const router = Router();

// Schema for summarization requests
const summarizationRequestSchema = z.object({
  documentId: z.number(),
  summaryType: z.enum(['executive', 'technical', 'comprehensive', 'bullet-points', 'compliance']),
  targetLength: z.enum(['short', 'medium', 'long']),
  focusAreas: z.array(z.string()).optional(),
  includeActionItems: z.boolean().optional(),
  includeCompliance: z.boolean().optional()
});

// Get all available documents for summarization
router.get('/documents', async (req, res) => {
  try {
    const documents = await DocumentSummarizationService.getAvailableDocuments();
    res.json(documents);
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Search documents for summarization
router.get('/documents/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || typeof q !== 'string') {
      return res.status(400).json({ error: 'Search query is required' });
    }
    
    const results = await DocumentSummarizationService.searchDocuments(q);
    res.json(results);
  } catch (error) {
    console.error('Error searching documents:', error);
    res.status(500).json({ error: 'Failed to search documents' });
  }
});

// Generate document summary
router.post('/summarize', async (req, res) => {
  try {
    const request = summarizationRequestSchema.parse(req.body);
    
    // For now, use a default user context
    // In a real application, this would come from authentication
    const userContext = {
      userId: 'demo-user',
      departmentId: 1,
      roleId: 1
    };
    
    const summary = await DocumentSummarizationService.generateDocumentSummary(request, userContext);
    res.json(summary);
  } catch (error) {
    console.error('Error generating summary:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid request parameters', details: error.errors });
    } else if (error.message.includes('not found')) {
      res.status(404).json({ error: error.message });
    } else if (error.message.includes('too short')) {
      res.status(400).json({ error: error.message });
    } else {
      res.status(500).json({ error: 'Failed to generate summary' });
    }
  }
});

// Get summary history for a document
router.get('/documents/:id/history', async (req, res) => {
  try {
    const documentId = parseInt(req.params.id);
    
    if (isNaN(documentId)) {
      return res.status(400).json({ error: 'Invalid document ID' });
    }
    
    const history = await DocumentSummarizationService.getSummaryHistory(documentId);
    res.json(history);
  } catch (error) {
    console.error('Error fetching summary history:', error);
    res.status(500).json({ error: 'Failed to fetch summary history' });
  }
});

// Get summarization templates/presets
router.get('/templates', async (req, res) => {
  try {
    const templates = [
      {
        id: 'executive',
        name: 'Executive Summary',
        description: 'High-level overview for leadership and decision makers',
        summaryType: 'executive',
        targetLength: 'short',
        includeActionItems: true,
        focusAreas: ['Strategic Impact', 'Key Decisions', 'Business Implications']
      },
      {
        id: 'technical',
        name: 'Technical Summary',
        description: 'Detailed technical analysis for implementation teams',
        summaryType: 'technical',
        targetLength: 'medium',
        includeActionItems: true,
        focusAreas: ['Procedures', 'Technical Requirements', 'Implementation']
      },
      {
        id: 'compliance',
        name: 'Compliance Summary',
        description: 'Focus on regulatory requirements and obligations',
        summaryType: 'compliance',
        targetLength: 'medium',
        includeCompliance: true,
        focusAreas: ['Regulatory Requirements', 'Obligations', 'Deadlines']
      },
      {
        id: 'comprehensive',
        name: 'Comprehensive Summary',
        description: 'Complete analysis covering all aspects',
        summaryType: 'comprehensive',
        targetLength: 'long',
        includeActionItems: true,
        includeCompliance: true,
        focusAreas: ['Overview', 'Details', 'Implementation', 'Compliance']
      },
      {
        id: 'bullet-points',
        name: 'Bullet Point Summary',
        description: 'Structured summary in easy-to-read bullet points',
        summaryType: 'bullet-points',
        targetLength: 'medium',
        includeActionItems: true,
        focusAreas: ['Key Points', 'Action Items', 'Important Notes']
      }
    ];
    
    res.json(templates);
  } catch (error) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

// Quick summarize endpoint for common use cases
router.post('/quick-summarize', async (req, res) => {
  try {
    const { documentId, template } = req.body;
    
    if (!documentId || !template) {
      return res.status(400).json({ error: 'Document ID and template are required' });
    }
    
    // Get template configuration
    const templates = {
      'executive': {
        summaryType: 'executive' as const,
        targetLength: 'short' as const,
        includeActionItems: true,
        focusAreas: ['Strategic Impact', 'Key Decisions']
      },
      'technical': {
        summaryType: 'technical' as const,
        targetLength: 'medium' as const,
        includeActionItems: true,
        focusAreas: ['Procedures', 'Implementation']
      },
      'compliance': {
        summaryType: 'compliance' as const,
        targetLength: 'medium' as const,
        includeCompliance: true,
        focusAreas: ['Regulatory Requirements', 'Obligations']
      }
    };
    
    const templateConfig = templates[template];
    if (!templateConfig) {
      return res.status(400).json({ error: 'Invalid template' });
    }
    
    const request: SummarizationRequest = {
      documentId: parseInt(documentId),
      ...templateConfig
    };
    
    const userContext = {
      userId: 'demo-user',
      departmentId: 1,
      roleId: 1
    };
    
    const summary = await DocumentSummarizationService.generateDocumentSummary(request, userContext);
    res.json(summary);
  } catch (error) {
    console.error('Error in quick summarize:', error);
    res.status(500).json({ error: 'Failed to generate quick summary' });
  }
});

// Get summarization statistics
router.get('/stats', async (req, res) => {
  try {
    const documents = await DocumentSummarizationService.getAvailableDocuments();
    
    const stats = {
      totalDocuments: documents.length,
      availableForSummarization: documents.filter(doc => doc.canSummarize).length,
      byCategory: documents.reduce((acc, doc) => {
        acc[doc.category] = (acc[doc.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      totalWords: documents.reduce((acc, doc) => acc + doc.wordCount, 0),
      averageWordCount: documents.length > 0 ? Math.round(documents.reduce((acc, doc) => acc + doc.wordCount, 0) / documents.length) : 0,
      recentDocuments: documents.slice(-5).reverse()
    };
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch summarization statistics' });
  }
});

export { router as documentSummarizationRouter };