import { Router } from 'express';
import { RedactionAIService } from '../services/redaction-ai';

const router = Router();

// Simple test endpoint without authentication for debugging
router.post('/test', async (req, res) => {
  try {
    const service = new RedactionAIService();
    const testText = "John Doe called from 555-123-4567 about his SSN 123-45-6789 and email john.doe@company.com";
    
    console.log("=== REDACTION TEST ===");
    console.log("Original text:", testText);
    
    const config = {
      userId: 'test-user',
      confidenceThreshold: 0.5,
      strictMode: false,
      auditLevel: 'standard' as const,
      languages: ['en'],
      department: 'general'
    };
    
    // Test analysis first
    console.log("=== Starting Analysis ===");
    const entities = await service.analyzeText(testText, config);
    console.log("Entities found:", entities.length);
    entities.forEach(entity => {
      console.log(`- ${entity.type}: "${entity.text}" (${entity.start}-${entity.end}) -> confidence: ${entity.confidence}, redacted: "${entity.redactedValue}"`);
    });
    
    // Test full redaction
    console.log("=== Starting Redaction ===");
    const result = await service.redactText(testText, config);
    console.log("Original text:", result.originalText);
    console.log("Redacted text:", result.redactedText);
    console.log("Text changed?", result.originalText !== result.redactedText);
    console.log("Entities in result:", result.entities.length);
    
    res.json({
      originalText: testText,
      redactedText: result.redactedText,
      entitiesFound: entities.length,
      entities: entities,
      isTextChanged: result.originalText !== result.redactedText,
      fullResult: result
    });
    
  } catch (error) {
    console.error("Test redaction error:", error);
    res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
  }
});

export default router;