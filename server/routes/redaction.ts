import { Router } from 'express';
import { RedactionAIService, type RedactionConfig, type RedactionRule } from '../services/redaction-ai';
import { storage } from '../storage';
import { adminOnlyMiddleware, managerOrAdminMiddleware, type AuthenticatedRequest } from '../middleware/admin-only';

const router = Router();

// Global redaction service instance
const redactionService = new RedactionAIService();

/**
 * Process text for redaction
 */
router.post('/process', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { 
      text, 
      config = {},
      previewMode = false 
    } = req.body;

    if (!text) {
      return res.status(400).json({ message: 'Text is required' });
    }

    const redactionConfig: RedactionConfig = {
      userId: req.user?.id,
      userRole: req.user?.roleId?.toString(),
      department: req.user?.departmentId?.toString() || 'general',
      strictMode: true,
      allowOverrides: false,
      auditLevel: 'standard',
      languages: ['en'],
      confidenceThreshold: 0.7,
      ...config
    };

    if (previewMode) {
      // Analyze without redacting
      const entities = await redactionService.analyzeText(text, redactionConfig);
      res.json({
        entities,
        totalDetected: entities.length,
        categoryCounts: entities.reduce((acc, entity) => {
          acc[entity.category] = (acc[entity.category] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      });
    } else {
      // Full redaction
      const result = await redactionService.redactText(text, redactionConfig);
      res.json(result);
    }

  } catch (error) {
    console.error('Redaction processing error:', error);
    res.status(500).json({ 
      message: 'Redaction processing failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Batch redaction for multiple texts
 */
router.post('/batch', managerOrAdminMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { 
      texts, 
      config = {} 
    } = req.body;

    if (!Array.isArray(texts) || texts.length === 0) {
      return res.status(400).json({ message: 'Texts array is required' });
    }

    const redactionConfig: RedactionConfig = {
      userId: req.user?.id,
      userRole: req.user?.roleId?.toString(),
      department: req.user?.departmentId?.toString() || 'general',
      strictMode: true,
      allowOverrides: false,
      auditLevel: 'standard',
      languages: ['en'],
      confidenceThreshold: 0.7,
      ...config
    };

    const results = [];
    for (const text of texts) {
      try {
        const result = await redactionService.redactText(text, redactionConfig);
        results.push(result);
      } catch (error) {
        results.push({
          originalText: text,
          error: error instanceof Error ? error.message : 'Processing failed',
          success: false
        });
      }
    }

    res.json({
      results,
      summary: {
        total: texts.length,
        successful: results.filter((r: any) => !r.error).length,
        failed: results.filter((r: any) => r.error).length
      }
    });

  } catch (error) {
    console.error('Batch redaction error:', error);
    res.status(500).json({ 
      message: 'Batch redaction failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Get redaction rules
 */
router.get('/rules', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const rules = await redactionService.getRedactionRules();
    res.json(rules);
  } catch (error) {
    console.error('Error fetching redaction rules:', error);
    res.status(500).json({ 
      message: 'Failed to fetch redaction rules', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Add new redaction rule
 */
router.post('/rules', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const ruleData = req.body;
    const rule = await redactionService.addRedactionRule(ruleData);
    res.json(rule);
  } catch (error) {
    console.error('Error adding redaction rule:', error);
    res.status(500).json({ 
      message: 'Failed to add redaction rule', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Update redaction rule
 */
router.put('/rules/:id', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const rule = await redactionService.updateRedactionRule(id, updates);
    res.json(rule);
  } catch (error) {
    console.error('Error updating redaction rule:', error);
    res.status(500).json({ 
      message: 'Failed to update redaction rule', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Delete redaction rule
 */
router.delete('/rules/:id', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    await redactionService.deleteRedactionRule(id);
    res.json({ message: 'Rule deleted successfully' });
  } catch (error) {
    console.error('Error deleting redaction rule:', error);
    res.status(500).json({ 
      message: 'Failed to delete redaction rule', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Export redaction rules
 */
router.get('/rules/export', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const rules = await redactionService.getRedactionRules();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="redaction-rules.json"');
    res.json(rules);
  } catch (error) {
    console.error('Error exporting redaction rules:', error);
    res.status(500).json({ 
      message: 'Failed to export redaction rules', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Get redaction statistics
 */
router.get('/statistics', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const statistics = await redactionService.getRedactionStatistics();
    res.json(statistics);
  } catch (error) {
    console.error('Error fetching redaction statistics:', error);
    res.status(500).json({ 
      message: 'Failed to fetch redaction statistics', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Get compliance report
 */
router.get('/compliance-report', adminOnlyMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const report = await redactionService.getComplianceReport();
    res.json(report);
  } catch (error) {
    console.error('Error generating compliance report:', error);
    res.status(500).json({ 
      message: 'Failed to generate compliance report', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

export default router;