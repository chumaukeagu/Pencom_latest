import { Router } from "express";
import { SecurityService } from "../services/security";
import { z } from "zod";

const router = Router();

// Data Loss Prevention - Content scanning
router.post('/scan-content', async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }
    
    const scanResult = await SecurityService.scanContent(content);
    res.json(scanResult);
  } catch (error) {
    console.error('Error scanning content:', error);
    res.status(500).json({ error: 'Failed to scan content' });
  }
});

// Multi-Factor Authentication setup
router.post('/setup-mfa', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const mfaSetup = await SecurityService.setupMFA(userId);
    res.json(mfaSetup);
  } catch (error) {
    console.error('Error setting up MFA:', error);
    res.status(500).json({ error: 'Failed to setup MFA' });
  }
});

// Verify MFA token
router.post('/verify-mfa', async (req, res) => {
  try {
    const { userId, token } = req.body;
    
    if (!userId || !token) {
      return res.status(400).json({ error: 'User ID and token are required' });
    }
    
    const isValid = await SecurityService.verifyMFA(userId, token);
    res.json({ valid: isValid });
  } catch (error) {
    console.error('Error verifying MFA:', error);
    res.status(500).json({ error: 'Failed to verify MFA' });
  }
});

// Create secure session
router.post('/create-session', async (req, res) => {
  try {
    const { userId, deviceInfo } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const session = await SecurityService.createSecureSession(userId, deviceInfo || {});
    res.json(session);
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

// Get security metrics
router.get('/metrics', async (req, res) => {
  try {
    const metrics = await SecurityService.getSecurityMetrics();
    res.json(metrics);
  } catch (error) {
    console.error('Error fetching security metrics:', error);
    res.status(500).json({ error: 'Failed to fetch security metrics' });
  }
});

// Generate compliance report
router.post('/compliance-report', async (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();
    
    const report = await SecurityService.generateComplianceReport(start, end);
    res.json(report);
  } catch (error) {
    console.error('Error generating compliance report:', error);
    res.status(500).json({ error: 'Failed to generate compliance report' });
  }
});

// Threat detection
router.post('/detect-threats', async (req, res) => {
  try {
    const { userId, activity } = req.body;
    
    if (!userId || !activity) {
      return res.status(400).json({ error: 'User ID and activity data are required' });
    }
    
    const threats = await SecurityService.detectThreats(userId, activity);
    res.json(threats);
  } catch (error) {
    console.error('Error detecting threats:', error);
    res.status(500).json({ error: 'Failed to detect threats' });
  }
});

// Log security event
router.post('/log-event', async (req, res) => {
  try {
    const eventSchema = z.object({
      userId: z.string(),
      eventType: z.string(),
      severity: z.enum(['low', 'medium', 'high', 'critical']),
      details: z.string(),
      ipAddress: z.string().optional(),
      userAgent: z.string().optional()
    });
    
    const event = eventSchema.parse(req.body);
    await SecurityService.logSecurityEvent(event);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error logging security event:', error);
    res.status(500).json({ error: 'Failed to log security event' });
  }
});

export default router;