import { db } from "../db";
import { workflows, workflowSteps, workflowExecutions, users, messages } from "@shared/schema";
import { eq, and, count, desc, sql } from "drizzle-orm";

export interface WorkflowDefinition {
  id: number;
  name: string;
  description: string;
  triggerType: 'manual' | 'automatic' | 'scheduled' | 'event';
  triggerConditions: any;
  steps: WorkflowStep[];
  isActive: boolean;
  departmentId?: number;
}

export interface WorkflowStep {
  id: number;
  stepNumber: number;
  stepType: 'approval' | 'notification' | 'api_call' | 'ai_response' | 'data_update' | 'escalation';
  configuration: any;
  conditions?: any;
  nextSteps?: number[];
}

export interface WorkflowExecution {
  id: number;
  workflowId: number;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  currentStep: number;
  context: any;
  startedAt: Date;
  completedAt?: Date;
  executedBy: string;
}

export class WorkflowService {
  // Create workflow templates
  static async createWorkflowTemplate(workflow: Omit<WorkflowDefinition, 'id'>): Promise<WorkflowDefinition> {
    // Create workflow
    const [newWorkflow] = await db
      .insert(workflows)
      .values({
        name: workflow.name,
        description: workflow.description,
        triggerType: workflow.triggerType,
        triggerConditions: JSON.stringify(workflow.triggerConditions),
        isActive: workflow.isActive,
        departmentId: workflow.departmentId
      })
      .returning();

    // Create workflow steps
    const steps: WorkflowStep[] = [];
    for (const step of workflow.steps) {
      const [newStep] = await db
        .insert(workflowSteps)
        .values({
          workflowId: newWorkflow.id,
          stepNumber: step.stepNumber,
          stepType: step.stepType,
          configuration: JSON.stringify(step.configuration),
          conditions: step.conditions ? JSON.stringify(step.conditions) : null,
          nextSteps: step.nextSteps ? JSON.stringify(step.nextSteps) : null
        })
        .returning();

      steps.push({
        id: newStep.id,
        stepNumber: newStep.stepNumber,
        stepType: newStep.stepType as any,
        configuration: JSON.parse(newStep.configuration),
        conditions: newStep.conditions ? JSON.parse(newStep.conditions) : undefined,
        nextSteps: newStep.nextSteps ? JSON.parse(newStep.nextSteps) : undefined
      });
    }

    return {
      id: newWorkflow.id,
      name: newWorkflow.name,
      description: newWorkflow.description,
      triggerType: newWorkflow.triggerType as any,
      triggerConditions: JSON.parse(newWorkflow.triggerConditions),
      steps: steps.sort((a, b) => a.stepNumber - b.stepNumber),
      isActive: newWorkflow.isActive,
      departmentId: newWorkflow.departmentId
    };
  }

  // Execute workflow
  static async executeWorkflow(workflowId: number, context: any, executedBy: string): Promise<WorkflowExecution> {
    const workflow = await this.getWorkflow(workflowId);
    if (!workflow) {
      throw new Error('Workflow not found');
    }

    // Create execution record
    const [execution] = await db
      .insert(workflowExecutions)
      .values({
        workflowId,
        status: 'running',
        currentStep: 1,
        context: JSON.stringify(context),
        startedAt: new Date(),
        executedBy
      })
      .returning();

    // Start execution
    try {
      await this.executeWorkflowStep(execution.id, 1, context);
      
      // Update status
      await db
        .update(workflowExecutions)
        .set({ status: 'completed', completedAt: new Date() })
        .where(eq(workflowExecutions.id, execution.id));

      return {
        id: execution.id,
        workflowId: execution.workflowId,
        status: 'completed',
        currentStep: execution.currentStep,
        context: JSON.parse(execution.context),
        startedAt: execution.startedAt,
        completedAt: new Date(),
        executedBy: execution.executedBy
      };
    } catch (error) {
      await db
        .update(workflowExecutions)
        .set({ status: 'failed' })
        .where(eq(workflowExecutions.id, execution.id));
      
      throw error;
    }
  }

  // Execute individual workflow step
  static async executeWorkflowStep(executionId: number, stepNumber: number, context: any): Promise<void> {
    const [execution] = await db
      .select()
      .from(workflowExecutions)
      .where(eq(workflowExecutions.id, executionId));

    if (!execution) {
      throw new Error('Execution not found');
    }

    const workflow = await this.getWorkflow(execution.workflowId);
    const step = workflow?.steps.find(s => s.stepNumber === stepNumber);

    if (!step) {
      throw new Error('Step not found');
    }

    // Execute step based on type
    switch (step.stepType) {
      case 'approval':
        await this.executeApprovalStep(step, context);
        break;
      case 'notification':
        await this.executeNotificationStep(step, context);
        break;
      case 'api_call':
        await this.executeApiCallStep(step, context);
        break;
      case 'ai_response':
        await this.executeAiResponseStep(step, context);
        break;
      case 'data_update':
        await this.executeDataUpdateStep(step, context);
        break;
      case 'escalation':
        await this.executeEscalationStep(step, context);
        break;
      default:
        throw new Error(`Unknown step type: ${step.stepType}`);
    }

    // Update current step
    await db
      .update(workflowExecutions)
      .set({ currentStep: stepNumber })
      .where(eq(workflowExecutions.id, executionId));

    // Execute next steps if any
    if (step.nextSteps && step.nextSteps.length > 0) {
      for (const nextStep of step.nextSteps) {
        await this.executeWorkflowStep(executionId, nextStep, context);
      }
    }
  }

  // Step execution methods
  static async executeApprovalStep(step: WorkflowStep, context: any): Promise<void> {
    // Send approval request
    console.log('Approval step:', step.configuration);
    // Would integrate with approval system
  }

  static async executeNotificationStep(step: WorkflowStep, context: any): Promise<void> {
    // Send notification
    console.log('Notification step:', step.configuration);
    // Would integrate with notification service
  }

  static async executeApiCallStep(step: WorkflowStep, context: any): Promise<void> {
    // Make API call
    console.log('API call step:', step.configuration);
    // Would make actual API call
  }

  static async executeAiResponseStep(step: WorkflowStep, context: any): Promise<void> {
    // Generate AI response
    console.log('AI response step:', step.configuration);
    // Would generate AI response
  }

  static async executeDataUpdateStep(step: WorkflowStep, context: any): Promise<void> {
    // Update data
    console.log('Data update step:', step.configuration);
    // Would update database
  }

  static async executeEscalationStep(step: WorkflowStep, context: any): Promise<void> {
    // Escalate to manager/admin
    console.log('Escalation step:', step.configuration);
    // Would escalate to appropriate person
  }

  // Get workflow by ID
  static async getWorkflow(id: number): Promise<WorkflowDefinition | null> {
    const [workflow] = await db
      .select()
      .from(workflows)
      .where(eq(workflows.id, id));

    if (!workflow) {
      return null;
    }

    const steps = await db
      .select()
      .from(workflowSteps)
      .where(eq(workflowSteps.workflowId, id))
      .orderBy(workflowSteps.stepNumber);

    return {
      id: workflow.id,
      name: workflow.name,
      description: workflow.description,
      triggerType: workflow.triggerType as any,
      triggerConditions: JSON.parse(workflow.triggerConditions),
      isActive: workflow.isActive,
      departmentId: workflow.departmentId,
      steps: steps.map(step => ({
        id: step.id,
        stepNumber: step.stepNumber,
        stepType: step.stepType as any,
        configuration: JSON.parse(step.configuration),
        conditions: step.conditions ? JSON.parse(step.conditions) : undefined,
        nextSteps: step.nextSteps ? JSON.parse(step.nextSteps) : undefined
      }))
    };
  }

  // Get all workflows
  static async getAllWorkflows(departmentId?: number): Promise<WorkflowDefinition[]> {
    const workflowsQuery = departmentId 
      ? db.select().from(workflows).where(eq(workflows.departmentId, departmentId))
      : db.select().from(workflows);

    const workflowsResult = await workflowsQuery;
    const workflows: WorkflowDefinition[] = [];

    for (const workflow of workflowsResult) {
      const steps = await db
        .select()
        .from(workflowSteps)
        .where(eq(workflowSteps.workflowId, workflow.id))
        .orderBy(workflowSteps.stepNumber);

      workflows.push({
        id: workflow.id,
        name: workflow.name,
        description: workflow.description,
        triggerType: workflow.triggerType as any,
        triggerConditions: JSON.parse(workflow.triggerConditions),
        isActive: workflow.isActive,
        departmentId: workflow.departmentId,
        steps: steps.map(step => ({
          id: step.id,
          stepNumber: step.stepNumber,
          stepType: step.stepType as any,
          configuration: JSON.parse(step.configuration),
          conditions: step.conditions ? JSON.parse(step.conditions) : undefined,
          nextSteps: step.nextSteps ? JSON.parse(step.nextSteps) : undefined
        }))
      });
    }

    return workflows;
  }

  // Trigger workflow based on events
  static async triggerWorkflows(eventType: string, eventData: any): Promise<void> {
    const triggeredWorkflows = await db
      .select()
      .from(workflows)
      .where(and(
        eq(workflows.isActive, true),
        eq(workflows.triggerType, 'event')
      ));

    for (const workflow of triggeredWorkflows) {
      const conditions = JSON.parse(workflow.triggerConditions);
      if (conditions.eventType === eventType) {
        await this.executeWorkflow(workflow.id, eventData, 'system');
      }
    }
  }

  // Get workflow execution history
  static async getExecutionHistory(workflowId?: number, limit: number = 50): Promise<WorkflowExecution[]> {
    const query = workflowId 
      ? db.select().from(workflowExecutions).where(eq(workflowExecutions.workflowId, workflowId))
      : db.select().from(workflowExecutions);

    const executions = await query
      .orderBy(desc(workflowExecutions.startedAt))
      .limit(limit);

    return executions.map(execution => ({
      id: execution.id,
      workflowId: execution.workflowId,
      status: execution.status as any,
      currentStep: execution.currentStep,
      context: JSON.parse(execution.context),
      startedAt: execution.startedAt,
      completedAt: execution.completedAt,
      executedBy: execution.executedBy
    }));
  }

  // Create default workflows
  static async createDefaultWorkflows(): Promise<void> {
    const defaultWorkflows = [
      {
        name: 'Employee Leave Request',
        description: 'Automated workflow for processing employee leave requests',
        triggerType: 'manual' as const,
        triggerConditions: { eventType: 'leave_request' },
        isActive: true,
        steps: [
          {
            stepNumber: 1,
            stepType: 'approval' as const,
            configuration: { approver: 'supervisor', timeout: 24 }
          },
          {
            stepNumber: 2,
            stepType: 'notification' as const,
            configuration: { recipient: 'hr', template: 'leave_approved' }
          },
          {
            stepNumber: 3,
            stepType: 'data_update' as const,
            configuration: { table: 'employee_leaves', status: 'approved' }
          }
        ]
      },
      {
        name: 'Security Incident Response',
        description: 'Automated response to security incidents',
        triggerType: 'event' as const,
        triggerConditions: { eventType: 'security_incident' },
        isActive: true,
        steps: [
          {
            stepNumber: 1,
            stepType: 'notification' as const,
            configuration: { recipient: 'security_team', priority: 'high' }
          },
          {
            stepNumber: 2,
            stepType: 'escalation' as const,
            configuration: { escalateTo: 'security_manager', timeout: 15 }
          }
        ]
      },
      {
        name: 'New Employee Onboarding',
        description: 'Automated onboarding workflow for new employees',
        triggerType: 'manual' as const,
        triggerConditions: { eventType: 'new_employee' },
        isActive: true,
        steps: [
          {
            stepNumber: 1,
            stepType: 'ai_response' as const,
            configuration: { template: 'welcome_message' }
          },
          {
            stepNumber: 2,
            stepType: 'notification' as const,
            configuration: { recipient: 'it_team', template: 'setup_accounts' }
          },
          {
            stepNumber: 3,
            stepType: 'data_update' as const,
            configuration: { table: 'employees', status: 'onboarding' }
          }
        ]
      }
    ];

    for (const workflow of defaultWorkflows) {
      try {
        await this.createWorkflowTemplate(workflow);
        console.log(`Created workflow: ${workflow.name}`);
      } catch (error) {
        console.log(`Workflow ${workflow.name} already exists or failed to create`);
      }
    }
  }
}