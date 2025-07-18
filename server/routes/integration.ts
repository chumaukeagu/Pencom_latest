import { Router } from "express";
import { IntegrationService } from "../services/integration";
import { z } from "zod";

const router = Router();

// Connect HRIS
router.post('/hris/connect', async (req, res) => {
  try {
    const schema = z.object({
      endpoint: z.string().url(),
      apiKey: z.string(),
      type: z.enum(['bamboo', 'workday', 'adp', 'peoplesoft'])
    });
    
    const config = schema.parse(req.body);
    const integration = await IntegrationService.connectHRIS(config);
    
    res.status(201).json(integration);
  } catch (error) {
    console.error('Error connecting HRIS:', error);
    res.status(500).json({ error: 'Failed to connect HRIS' });
  }
});

// Connect ERP
router.post('/erp/connect', async (req, res) => {
  try {
    const schema = z.object({
      endpoint: z.string().url(),
      credentials: z.any(),
      type: z.enum(['sap', 'oracle', 'dynamics', 'custom'])
    });
    
    const config = schema.parse(req.body);
    const integration = await IntegrationService.connectERP(config);
    
    res.status(201).json(integration);
  } catch (error) {
    console.error('Error connecting ERP:', error);
    res.status(500).json({ error: 'Failed to connect ERP' });
  }
});

// Connect Microsoft Teams
router.post('/teams/connect', async (req, res) => {
  try {
    const schema = z.object({
      tenantId: z.string(),
      clientId: z.string(),
      clientSecret: z.string(),
      webhookUrl: z.string().url()
    });
    
    const config = schema.parse(req.body);
    const integration = await IntegrationService.connectTeams(config);
    
    res.status(201).json(integration);
  } catch (error) {
    console.error('Error connecting Teams:', error);
    res.status(500).json({ error: 'Failed to connect Teams' });
  }
});

// Connect Slack
router.post('/slack/connect', async (req, res) => {
  try {
    const schema = z.object({
      botToken: z.string(),
      signingSecret: z.string(),
      webhookUrl: z.string().url()
    });
    
    const config = schema.parse(req.body);
    const integration = await IntegrationService.connectSlack(config);
    
    res.status(201).json(integration);
  } catch (error) {
    console.error('Error connecting Slack:', error);
    res.status(500).json({ error: 'Failed to connect Slack' });
  }
});

// Make API call to integrated system
router.post('/:id/api-call', async (req, res) => {
  try {
    const integrationId = parseInt(req.params.id);
    const { method, path, data, headers } = req.body;
    
    const response = await IntegrationService.makeAPICall(
      integrationId, 
      method, 
      path, 
      data, 
      headers
    );
    
    res.json(response);
  } catch (error) {
    console.error('Error making API call:', error);
    res.status(500).json({ error: 'Failed to make API call' });
  }
});

// Sync employee data from HRIS
router.post('/:id/sync-employees', async (req, res) => {
  try {
    const integrationId = parseInt(req.params.id);
    const result = await IntegrationService.syncEmployeeData(integrationId);
    
    res.json(result);
  } catch (error) {
    console.error('Error syncing employee data:', error);
    res.status(500).json({ error: 'Failed to sync employee data' });
  }
});

// Send Teams notification
router.post('/:id/teams/notify', async (req, res) => {
  try {
    const integrationId = parseInt(req.params.id);
    const { channelId, message, priority = 'medium' } = req.body;
    
    if (!channelId || !message) {
      return res.status(400).json({ error: 'Channel ID and message are required' });
    }
    
    const response = await IntegrationService.sendTeamsNotification(
      integrationId, 
      channelId, 
      message, 
      priority
    );
    
    res.json(response);
  } catch (error) {
    console.error('Error sending Teams notification:', error);
    res.status(500).json({ error: 'Failed to send Teams notification' });
  }
});

// Send Slack notification
router.post('/:id/slack/notify', async (req, res) => {
  try {
    const integrationId = parseInt(req.params.id);
    const { channel, message, attachments } = req.body;
    
    if (!channel || !message) {
      return res.status(400).json({ error: 'Channel and message are required' });
    }
    
    const response = await IntegrationService.sendSlackNotification(
      integrationId, 
      channel, 
      message, 
      attachments
    );
    
    res.json(response);
  } catch (error) {
    console.error('Error sending Slack notification:', error);
    res.status(500).json({ error: 'Failed to send Slack notification' });
  }
});

// Create calendar event
router.post('/:id/calendar/event', async (req, res) => {
  try {
    const integrationId = parseInt(req.params.id);
    const eventSchema = z.object({
      title: z.string(),
      startTime: z.string().transform(str => new Date(str)),
      endTime: z.string().transform(str => new Date(str)),
      attendees: z.array(z.string().email()),
      description: z.string().optional()
    });
    
    const event = eventSchema.parse(req.body);
    const response = await IntegrationService.createCalendarEvent(integrationId, event);
    
    res.json(response);
  } catch (error) {
    console.error('Error creating calendar event:', error);
    res.status(500).json({ error: 'Failed to create calendar event' });
  }
});

// Upload document
router.post('/:id/documents/upload', async (req, res) => {
  try {
    const integrationId = parseInt(req.params.id);
    const { fileName, content, folder } = req.body;
    
    if (!fileName || !content) {
      return res.status(400).json({ error: 'File name and content are required' });
    }
    
    const buffer = Buffer.from(content, 'base64');
    const response = await IntegrationService.uploadDocument(
      integrationId, 
      fileName, 
      buffer, 
      folder
    );
    
    res.json(response);
  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({ error: 'Failed to upload document' });
  }
});

// Get all integrations
router.get('/', async (req, res) => {
  try {
    const integrations = await IntegrationService.getAllIntegrations();
    res.json(integrations);
  } catch (error) {
    console.error('Error fetching integrations:', error);
    res.status(500).json({ error: 'Failed to fetch integrations' });
  }
});

// Test integration connection
router.post('/:id/test', async (req, res) => {
  try {
    const integrationId = parseInt(req.params.id);
    const result = await IntegrationService.testIntegration(integrationId);
    
    res.json(result);
  } catch (error) {
    console.error('Error testing integration:', error);
    res.status(500).json({ error: 'Failed to test integration' });
  }
});

// Handle webhook
router.post('/:id/webhook', async (req, res) => {
  try {
    const integrationId = parseInt(req.params.id);
    const payload = req.body;
    const headers = req.headers as Record<string, string>;
    
    await IntegrationService.handleWebhook(integrationId, payload, headers);
    res.json({ success: true });
  } catch (error) {
    console.error('Error handling webhook:', error);
    res.status(500).json({ error: 'Failed to handle webhook' });
  }
});

export default router;