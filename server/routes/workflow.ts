import { Router } from "express";
import { WorkflowService } from "../services/workflow";
import { z } from "zod";

const router = Router();

// Create workflow template
router.post('/create', async (req, res) => {
  try {
    const workflowSchema = z.object({
      name: z.string(),
      description: z.string(),
      triggerType: z.enum(['manual', 'automatic', 'scheduled', 'event']),
      triggerConditions: z.any(),
      steps: z.array(z.object({
        stepNumber: z.number(),
        stepType: z.enum(['approval', 'notification', 'api_call', 'ai_response', 'data_update', 'escalation']),
        configuration: z.any(),
        conditions: z.any().optional(),
        nextSteps: z.array(z.number()).optional()
      })),
      isActive: z.boolean().default(true),
      departmentId: z.number().optional()
    });
    
    const workflow = workflowSchema.parse(req.body);
    const created = await WorkflowService.createWorkflowTemplate(workflow);
    
    res.status(201).json(created);
  } catch (error) {
    console.error('Error creating workflow:', error);
    res.status(500).json({ error: 'Failed to create workflow' });
  }
});

// Execute workflow
router.post('/:id/execute', async (req, res) => {
  try {
    const workflowId = parseInt(req.params.id);
    const { context, executedBy } = req.body;
    
    if (!context || !executedBy) {
      return res.status(400).json({ error: 'Context and executedBy are required' });
    }
    
    const execution = await WorkflowService.executeWorkflow(workflowId, context, executedBy);
    res.json(execution);
  } catch (error) {
    console.error('Error executing workflow:', error);
    res.status(500).json({ error: 'Failed to execute workflow' });
  }
});

// Get workflow by ID
router.get('/:id', async (req, res) => {
  try {
    const workflowId = parseInt(req.params.id);
    const workflow = await WorkflowService.getWorkflow(workflowId);
    
    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    res.json(workflow);
  } catch (error) {
    console.error('Error fetching workflow:', error);
    res.status(500).json({ error: 'Failed to fetch workflow' });
  }
});

// Get all workflows
router.get('/', async (req, res) => {
  try {
    const { departmentId } = req.query;
    const workflows = await WorkflowService.getAllWorkflows(
      departmentId ? parseInt(departmentId as string) : undefined
    );
    
    res.json(workflows);
  } catch (error) {
    console.error('Error fetching workflows:', error);
    res.status(500).json({ error: 'Failed to fetch workflows' });
  }
});

// Get workflow execution history
router.get('/:id/executions', async (req, res) => {
  try {
    const workflowId = parseInt(req.params.id);
    const { limit = 50 } = req.query;
    
    const executions = await WorkflowService.getExecutionHistory(
      workflowId, 
      parseInt(limit as string)
    );
    
    res.json(executions);
  } catch (error) {
    console.error('Error fetching execution history:', error);
    res.status(500).json({ error: 'Failed to fetch execution history' });
  }
});

// Get all execution history
router.get('/executions/all', async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    const executions = await WorkflowService.getExecutionHistory(
      undefined, 
      parseInt(limit as string)
    );
    
    res.json(executions);
  } catch (error) {
    console.error('Error fetching all executions:', error);
    res.status(500).json({ error: 'Failed to fetch executions' });
  }
});

// Trigger workflows based on events
router.post('/trigger', async (req, res) => {
  try {
    const { eventType, eventData } = req.body;
    
    if (!eventType || !eventData) {
      return res.status(400).json({ error: 'Event type and data are required' });
    }
    
    await WorkflowService.triggerWorkflows(eventType, eventData);
    res.json({ success: true });
  } catch (error) {
    console.error('Error triggering workflows:', error);
    res.status(500).json({ error: 'Failed to trigger workflows' });
  }
});

// Create default workflows
router.post('/create-defaults', async (req, res) => {
  try {
    await WorkflowService.createDefaultWorkflows();
    res.json({ success: true, message: 'Default workflows created' });
  } catch (error) {
    console.error('Error creating default workflows:', error);
    res.status(500).json({ error: 'Failed to create default workflows' });
  }
});

export default router;