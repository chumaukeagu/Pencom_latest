import { db } from "../db";
import { integrations, apiKeys, externalSources } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IntegrationConfig {
  id: number;
  name: string;
  type: 'HRIS' | 'ERP' | 'CRM' | 'DOCUMENT_MANAGEMENT' | 'CALENDAR' | 'EMAIL' | 'SLACK' | 'TEAMS' | 'CUSTOM';
  endpoint: string;
  authType: 'API_KEY' | 'OAUTH' | 'BASIC' | 'BEARER';
  configuration: any;
  isActive: boolean;
  webhookUrl?: string;
  rateLimits?: {
    requestsPerMinute: number;
    requestsPerHour: number;
  };
}

export interface APIResponse {
  success: boolean;
  data?: any;
  error?: string;
  statusCode?: number;
  headers?: Record<string, string>;
}

export class IntegrationService {
  // HRIS Integration
  static async connectHRIS(config: {
    endpoint: string;
    apiKey: string;
    type: 'bamboo' | 'workday' | 'adp' | 'peoplesoft';
  }): Promise<IntegrationConfig> {
    const integration = await db
      .insert(integrations)
      .values({
        name: `HRIS - ${config.type.toUpperCase()}`,
        type: 'HRIS',
        endpoint: config.endpoint,
        authType: 'API_KEY',
        configuration: JSON.stringify(config),
        isActive: true
      })
      .returning();

    return {
      id: integration[0].id,
      name: integration[0].name,
      type: integration[0].type as any,
      endpoint: integration[0].endpoint,
      authType: integration[0].authType as any,
      configuration: JSON.parse(integration[0].configuration),
      isActive: integration[0].isActive
    };
  }

  // ERP Integration
  static async connectERP(config: {
    endpoint: string;
    credentials: any;
    type: 'sap' | 'oracle' | 'dynamics' | 'custom';
  }): Promise<IntegrationConfig> {
    const integration = await db
      .insert(integrations)
      .values({
        name: `ERP - ${config.type.toUpperCase()}`,
        type: 'ERP',
        endpoint: config.endpoint,
        authType: 'OAUTH',
        configuration: JSON.stringify(config),
        isActive: true
      })
      .returning();

    return {
      id: integration[0].id,
      name: integration[0].name,
      type: integration[0].type as any,
      endpoint: integration[0].endpoint,
      authType: integration[0].authType as any,
      configuration: JSON.parse(integration[0].configuration),
      isActive: integration[0].isActive
    };
  }

  // Microsoft Teams Integration
  static async connectTeams(config: {
    tenantId: string;
    clientId: string;
    clientSecret: string;
    webhookUrl: string;
  }): Promise<IntegrationConfig> {
    const integration = await db
      .insert(integrations)
      .values({
        name: 'Microsoft Teams',
        type: 'TEAMS',
        endpoint: 'https://graph.microsoft.com/v1.0',
        authType: 'OAUTH',
        configuration: JSON.stringify(config),
        isActive: true,
        webhookUrl: config.webhookUrl
      })
      .returning();

    return {
      id: integration[0].id,
      name: integration[0].name,
      type: integration[0].type as any,
      endpoint: integration[0].endpoint,
      authType: integration[0].authType as any,
      configuration: JSON.parse(integration[0].configuration),
      isActive: integration[0].isActive,
      webhookUrl: integration[0].webhookUrl
    };
  }

  // Slack Integration
  static async connectSlack(config: {
    botToken: string;
    signingSecret: string;
    webhookUrl: string;
  }): Promise<IntegrationConfig> {
    const integration = await db
      .insert(integrations)
      .values({
        name: 'Slack',
        type: 'SLACK',
        endpoint: 'https://slack.com/api',
        authType: 'BEARER',
        configuration: JSON.stringify(config),
        isActive: true,
        webhookUrl: config.webhookUrl
      })
      .returning();

    return {
      id: integration[0].id,
      name: integration[0].name,
      type: integration[0].type as any,
      endpoint: integration[0].endpoint,
      authType: integration[0].authType as any,
      configuration: JSON.parse(integration[0].configuration),
      isActive: integration[0].isActive,
      webhookUrl: integration[0].webhookUrl
    };
  }

  // Make API call to integrated system
  static async makeAPICall(
    integrationId: number,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    data?: any,
    headers?: Record<string, string>
  ): Promise<APIResponse> {
    const [integration] = await db
      .select()
      .from(integrations)
      .where(eq(integrations.id, integrationId));

    if (!integration || !integration.isActive) {
      return {
        success: false,
        error: 'Integration not found or inactive'
      };
    }

    const config = JSON.parse(integration.configuration);
    const url = `${integration.endpoint}${path}`;

    try {
      // Build headers based on auth type
      const authHeaders: Record<string, string> = {};
      
      switch (integration.authType) {
        case 'API_KEY':
          authHeaders['Authorization'] = `Bearer ${config.apiKey}`;
          break;
        case 'BEARER':
          authHeaders['Authorization'] = `Bearer ${config.botToken || config.accessToken}`;
          break;
        case 'BASIC':
          const encoded = Buffer.from(`${config.username}:${config.password}`).toString('base64');
          authHeaders['Authorization'] = `Basic ${encoded}`;
          break;
        case 'OAUTH':
          authHeaders['Authorization'] = `Bearer ${config.accessToken}`;
          break;
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
          ...headers
        },
        body: data ? JSON.stringify(data) : undefined
      });

      const responseData = await response.json();

      return {
        success: response.ok,
        data: responseData,
        statusCode: response.status,
        headers: Object.fromEntries(response.headers.entries())
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Employee data sync from HRIS
  static async syncEmployeeData(integrationId: number): Promise<{
    success: boolean;
    syncedRecords: number;
    errors: string[];
  }> {
    const response = await this.makeAPICall(integrationId, 'GET', '/employees');
    
    if (!response.success) {
      return {
        success: false,
        syncedRecords: 0,
        errors: [response.error || 'Failed to fetch employee data']
      };
    }

    const employees = response.data?.employees || [];
    const errors: string[] = [];
    let syncedRecords = 0;

    for (const employee of employees) {
      try {
        // Sync employee data to local database
        // This would update the users table or a separate employees table
        console.log('Syncing employee:', employee.id);
        syncedRecords++;
      } catch (error) {
        errors.push(`Failed to sync employee ${employee.id}: ${error}`);
      }
    }

    return {
      success: errors.length === 0,
      syncedRecords,
      errors
    };
  }

  // Send Teams notification
  static async sendTeamsNotification(
    integrationId: number,
    channelId: string,
    message: string,
    priority: 'low' | 'medium' | 'high' = 'medium'
  ): Promise<APIResponse> {
    const messageData = {
      body: {
        content: message,
        contentType: 'text'
      },
      importance: priority
    };

    return await this.makeAPICall(
      integrationId,
      'POST',
      `/teams/${channelId}/messages`,
      messageData
    );
  }

  // Send Slack notification
  static async sendSlackNotification(
    integrationId: number,
    channel: string,
    message: string,
    attachments?: any[]
  ): Promise<APIResponse> {
    const messageData = {
      channel,
      text: message,
      attachments
    };

    return await this.makeAPICall(
      integrationId,
      'POST',
      '/chat.postMessage',
      messageData
    );
  }

  // Calendar integration
  static async createCalendarEvent(
    integrationId: number,
    event: {
      title: string;
      startTime: Date;
      endTime: Date;
      attendees: string[];
      description?: string;
    }
  ): Promise<APIResponse> {
    const eventData = {
      subject: event.title,
      start: {
        dateTime: event.startTime.toISOString(),
        timeZone: 'UTC'
      },
      end: {
        dateTime: event.endTime.toISOString(),
        timeZone: 'UTC'
      },
      attendees: event.attendees.map(email => ({
        emailAddress: { address: email }
      })),
      body: {
        content: event.description || '',
        contentType: 'text'
      }
    };

    return await this.makeAPICall(
      integrationId,
      'POST',
      '/me/events',
      eventData
    );
  }

  // Document management integration
  static async uploadDocument(
    integrationId: number,
    fileName: string,
    content: Buffer,
    folder?: string
  ): Promise<APIResponse> {
    const uploadData = {
      name: fileName,
      content: content.toString('base64'),
      folder: folder || 'root'
    };

    return await this.makeAPICall(
      integrationId,
      'POST',
      '/documents',
      uploadData
    );
  }

  // Get all integrations
  static async getAllIntegrations(): Promise<IntegrationConfig[]> {
    const integrationsResult = await db
      .select()
      .from(integrations)
      .orderBy(integrations.name);

    return integrationsResult.map(integration => {
      let configuration = {};
      let rateLimits = undefined;
      
      try {
        configuration = integration.configuration ? JSON.parse(integration.configuration) : {};
      } catch (e) {
        console.warn(`Failed to parse configuration for integration ${integration.id}:`, e);
        configuration = {};
      }
      
      try {
        rateLimits = integration.rateLimits ? JSON.parse(integration.rateLimits) : undefined;
      } catch (e) {
        console.warn(`Failed to parse rateLimits for integration ${integration.id}:`, e);
        rateLimits = undefined;
      }
      
      return {
        id: integration.id,
        name: integration.name,
        type: integration.type as any,
        endpoint: integration.endpoint,
        authType: integration.authType as any,
        configuration,
        isActive: integration.isActive,
        webhookUrl: integration.webhookUrl,
        rateLimits
      };
    });
  }

  // Test integration connection
  static async testIntegration(integrationId: number): Promise<{
    success: boolean;
    responseTime: number;
    error?: string;
  }> {
    const startTime = Date.now();
    const response = await this.makeAPICall(integrationId, 'GET', '/health');
    const responseTime = Date.now() - startTime;

    return {
      success: response.success,
      responseTime,
      error: response.error
    };
  }

  // Webhook handler
  static async handleWebhook(
    integrationId: number,
    payload: any,
    headers: Record<string, string>
  ): Promise<void> {
    const [integration] = await db
      .select()
      .from(integrations)
      .where(eq(integrations.id, integrationId));

    if (!integration) {
      throw new Error('Integration not found');
    }

    // Process webhook based on integration type
    switch (integration.type) {
      case 'SLACK':
        await this.processSlackWebhook(payload, headers);
        break;
      case 'TEAMS':
        await this.processTeamsWebhook(payload, headers);
        break;
      case 'HRIS':
        await this.processHRISWebhook(payload, headers);
        break;
      default:
        console.log('Unhandled webhook type:', integration.type);
    }
  }

  // Process Slack webhook
  static async processSlackWebhook(payload: any, headers: Record<string, string>): Promise<void> {
    if (payload.type === 'url_verification') {
      // Return challenge for Slack verification
      return;
    }

    if (payload.event && payload.event.type === 'message') {
      // Handle Slack message
      console.log('Slack message received:', payload.event.text);
      // Would process the message and potentially respond
    }
  }

  // Process Teams webhook
  static async processTeamsWebhook(payload: any, headers: Record<string, string>): Promise<void> {
    if (payload.type === 'message') {
      console.log('Teams message received:', payload.text);
      // Would process the Teams message
    }
  }

  // Process HRIS webhook
  static async processHRISWebhook(payload: any, headers: Record<string, string>): Promise<void> {
    if (payload.event === 'employee_updated') {
      console.log('Employee updated:', payload.employee);
      // Would sync employee data
    }
  }

  // Create default integrations
  static async createDefaultIntegrations(): Promise<void> {
    console.log('Default integrations would be created here');
    // In a real implementation, this would create sample integrations
  }
}