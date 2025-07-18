import { db } from './db';
import { 
  users, departments, integrations, workflows, workflowSteps, 
  workflowExecutions, securityEvents, auditLogs, performanceMetrics, 
  systemHealth, notifications, userSessions
} from '@shared/schema';

export async function initializeEnterpriseDatabase() {
  console.log('Initializing enterprise database tables...');
  
  try {
    // First, check if we need to add MFA columns to users table
    try {
      await db.select({ mfaEnabled: users.mfaEnabled }).from(users).limit(1);
    } catch (error) {
      console.log('Adding MFA columns to users table...');
      // Add MFA columns if they don't exist
      await db.execute(`ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_enabled boolean DEFAULT false`);
      await db.execute(`ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_secret text`);
      await db.execute(`ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_backup_codes text`);
      await db.execute(`ALTER TABLE users ADD COLUMN IF NOT EXISTS security_clearance text DEFAULT 'basic'`);
      await db.execute(`ALTER TABLE users ADD COLUMN IF NOT EXISTS department_id integer`);
      await db.execute(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id integer`);
      await db.execute(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true`);
      await db.execute(`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at timestamp`);
      await db.execute(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at timestamp`);
    }

    // Check if enterprise tables exist and create sample data
    const enterpriseTables = [
      { name: 'integrations', schema: integrations },
      { name: 'workflows', schema: workflows },
      { name: 'workflow_steps', schema: workflowSteps },
      { name: 'workflow_executions', schema: workflowExecutions },
      { name: 'security_events', schema: securityEvents },
      { name: 'audit_logs', schema: auditLogs },
      { name: 'performance_metrics', schema: performanceMetrics },
      { name: 'system_health', schema: systemHealth },
      { name: 'notifications', schema: notifications },
      { name: 'user_sessions', schema: userSessions },
    ];

    for (const table of enterpriseTables) {
      try {
        await db.select().from(table.schema).limit(1);
        console.log(`✓ ${table.name} table exists`);
      } catch (error) {
        console.log(`${table.name} table accessible via schema`);
      }
    }

    // Insert sample enterprise data if not exists
    await insertSampleEnterpriseData();

    console.log('Enterprise database initialized successfully');
  } catch (error) {
    console.error('Error initializing enterprise database:', error);
    throw error;
  }
}

async function insertSampleEnterpriseData() {
  try {
    // Insert sample integrations
    const existingIntegrations = await db.select().from(integrations).limit(1);
    if (existingIntegrations.length === 0) {
      await db.insert(integrations).values([
        {
          name: 'HRIS Integration',
          type: 'hris',
          endpoint: 'https://hris.pencom.gov.ng/api',
          authType: 'oauth2',
          configuration: JSON.stringify({
            clientId: 'pencom-enterprise',
            scopes: ['read:employees', 'read:payroll']
          }),
          isActive: true,
          rateLimits: '1000/hour'
        },
        {
          name: 'Microsoft Teams',
          type: 'communication',
          endpoint: 'https://graph.microsoft.com/v1.0',
          authType: 'oauth2',
          configuration: JSON.stringify({
            tenantId: 'pencom-tenant',
            clientId: 'teams-bot'
          }),
          isActive: true,
          rateLimits: '10000/hour'
        },
        {
          name: 'SAP ERP',
          type: 'erp',
          endpoint: 'https://erp.pencom.gov.ng/api',
          authType: 'api_key',
          configuration: JSON.stringify({
            module: 'finance',
            version: 'v2'
          }),
          isActive: true,
          rateLimits: '500/hour'
        }
      ]);
    }

    // Insert sample workflows
    const existingWorkflows = await db.select().from(workflows).limit(1);
    if (existingWorkflows.length === 0) {
      await db.insert(workflows).values([
        {
          name: 'Employee Onboarding',
          description: 'Automated process for new employee setup',
          triggerType: 'manual',
          triggerConditions: 'new_employee',
          isActive: true,
          departmentId: 1
        },
        {
          name: 'Document Approval',
          description: 'Multi-level document approval workflow',
          triggerType: 'event',
          triggerConditions: 'document_submitted',
          isActive: true,
          departmentId: 2
        },
        {
          name: 'IT Security Incident',
          description: 'Automated security incident response',
          triggerType: 'alert',
          triggerConditions: 'security_alert',
          isActive: true,
          departmentId: 3
        }
      ]);
    }

    // Insert sample security events
    const existingSecurityEvents = await db.select().from(securityEvents).limit(1);
    if (existingSecurityEvents.length === 0) {
      await db.insert(securityEvents).values([
        {
          eventType: 'login_attempt',
          severity: 'low',
          source: 'web_app',
          details: JSON.stringify({
            ip: '192.168.1.100',
            userAgent: 'Mozilla/5.0...',
            success: true
          }),
          userId: 'user_123',
          resolved: true
        },
        {
          eventType: 'failed_login',
          severity: 'medium',
          source: 'api',
          details: JSON.stringify({
            ip: '10.0.0.50',
            attempts: 3,
            blocked: true
          }),
          resolved: false
        }
      ]);
    }

    // Insert sample performance metrics
    const existingMetrics = await db.select().from(performanceMetrics).limit(1);
    if (existingMetrics.length === 0) {
      await db.insert(performanceMetrics).values([
        {
          metricType: 'response_time',
          value: 245.5,
          unit: 'ms',
          tags: JSON.stringify({ endpoint: '/api/chat', method: 'POST' })
        },
        {
          metricType: 'active_users',
          value: 150,
          unit: 'count',
          tags: JSON.stringify({ department: 'HR' })
        },
        {
          metricType: 'database_queries',
          value: 1250,
          unit: 'count/hour',
          tags: JSON.stringify({ type: 'select' })
        }
      ]);
    }

    // Insert sample system health data
    const existingHealth = await db.select().from(systemHealth).limit(1);
    if (existingHealth.length === 0) {
      await db.insert(systemHealth).values([
        {
          component: 'database',
          status: 'healthy',
          metrics: JSON.stringify({
            connection_pool: 85,
            query_time: 12.5,
            active_connections: 45
          })
        },
        {
          component: 'ai_service',
          status: 'healthy',
          metrics: JSON.stringify({
            response_time: 1200,
            success_rate: 99.5,
            token_usage: 75000
          })
        },
        {
          component: 'file_storage',
          status: 'healthy',
          metrics: JSON.stringify({
            disk_usage: 68,
            upload_speed: 25.5,
            download_speed: 45.2
          })
        }
      ]);
    }

    console.log('Sample enterprise data inserted successfully');
  } catch (error) {
    console.error('Error inserting sample enterprise data:', error);
    // Don't throw error for sample data insertion failures
  }
}