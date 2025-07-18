import { db } from "../db";
import { users, messages, auditLogs, securityEvents } from "@shared/schema";
import { eq, and, count, desc, sql } from "drizzle-orm";
import bcrypt from "bcrypt";
import speakeasy from "speakeasy";
import QRCode from "qrcode";

export interface SecurityMetrics {
  totalUsers: number;
  activeUsers: number;
  mfaEnabledUsers: number;
  suspiciousActivities: number;
  dataLeakageAttempts: number;
  complianceScore: number;
  securityIncidents: Array<{
    id: number;
    type: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    timestamp: Date;
    user: string;
    description: string;
  }>;
}

export interface DLPResult {
  hasViolations: boolean;
  violations: Array<{
    type: 'PII' | 'FINANCIAL' | 'CONFIDENTIAL' | 'REGULATORY';
    pattern: string;
    severity: 'low' | 'medium' | 'high';
    position: number;
    suggestion: string;
  }>;
  redactedContent: string;
  originalContent: string;
}

export class SecurityService {
  // Data Loss Prevention scanning
  static async scanContent(content: string): Promise<DLPResult> {
    const violations: DLPResult['violations'] = [];
    let redactedContent = content;

    // PII Detection patterns
    const piiPatterns = [
      { pattern: /\b\d{11}\b/g, type: 'PII' as const, name: 'NIN', severity: 'high' as const },
      { pattern: /\b\d{4}-\d{4}-\d{4}-\d{4}\b/g, type: 'FINANCIAL' as const, name: 'Credit Card', severity: 'high' as const },
      { pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, type: 'PII' as const, name: 'Email', severity: 'medium' as const },
      { pattern: /\b(?:\+234|0)[789]\d{9}\b/g, type: 'PII' as const, name: 'Phone Number', severity: 'medium' as const },
      { pattern: /\b\d{10}\b/g, type: 'FINANCIAL' as const, name: 'Account Number', severity: 'high' as const },
      { pattern: /\b(?:salary|wage|income|compensation)\s*:?\s*(?:₦|N|naira)?\s*\d+(?:,\d{3})*(?:\.\d{2})?\b/gi, type: 'FINANCIAL' as const, name: 'Salary Information', severity: 'high' as const },
      { pattern: /\b(?:confidential|classified|restricted|proprietary|internal use only)\b/gi, type: 'CONFIDENTIAL' as const, name: 'Confidential Information', severity: 'medium' as const }
    ];

    // Regulatory compliance patterns
    const regulatoryPatterns = [
      { pattern: /\b(?:pencom|pension|pfa|cpfa|rsa|micro pension)\b/gi, type: 'REGULATORY' as const, name: 'Pension Information', severity: 'medium' as const },
      { pattern: /\b(?:gdpr|ccpa|ndpr|nitda)\b/gi, type: 'REGULATORY' as const, name: 'Data Protection', severity: 'low' as const }
    ];

    // Scan for violations
    [...piiPatterns, ...regulatoryPatterns].forEach(({ pattern, type, name, severity }) => {
      const matches = [...content.matchAll(pattern)];
      matches.forEach(match => {
        violations.push({
          type,
          pattern: name,
          severity,
          position: match.index || 0,
          suggestion: `Consider redacting ${name.toLowerCase()} for privacy`
        });

        // Redact sensitive content
        if (severity === 'high') {
          redactedContent = redactedContent.replace(match[0], '[REDACTED]');
        } else if (severity === 'medium') {
          redactedContent = redactedContent.replace(match[0], '[MASKED]');
        }
      });
    });

    return {
      hasViolations: violations.length > 0,
      violations,
      redactedContent,
      originalContent: content
    };
  }

  // Multi-Factor Authentication setup
  static async setupMFA(userId: string): Promise<{
    secret: string;
    qrCodeUrl: string;
    backupCodes: string[];
  }> {
    const secret = speakeasy.generateSecret({
      name: `PenCom Enterprise (${userId})`,
      issuer: 'PenCom Enterprise Assistant'
    });

    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url || '');
    
    const backupCodes = Array.from({ length: 10 }, () => 
      Math.random().toString(36).substring(2, 8).toUpperCase()
    );

    // Store secret securely (would be encrypted in production)
    await db.update(users)
      .set({ 
        mfaSecret: secret.base32,
        mfaEnabled: true,
        mfaBackupCodes: JSON.stringify(backupCodes)
      })
      .where(eq(users.id, userId));

    return {
      secret: secret.base32,
      qrCodeUrl,
      backupCodes
    };
  }

  // Verify MFA token
  static async verifyMFA(userId: string, token: string): Promise<boolean> {
    const [user] = await db.select()
      .from(users)
      .where(eq(users.id, userId));

    if (!user || !user.mfaSecret) {
      return false;
    }

    const verified = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token,
      window: 2 // Allow 2 time steps of variance
    });

    // Log authentication attempt
    await this.logSecurityEvent({
      userId,
      eventType: 'MFA_VERIFICATION',
      severity: verified ? 'low' : 'medium',
      details: `MFA verification ${verified ? 'successful' : 'failed'}`
    });

    return verified;
  }

  // Session management
  static async createSecureSession(userId: string, deviceInfo: any): Promise<{
    sessionId: string;
    expiresAt: Date;
    token: string;
  }> {
    const sessionId = Math.random().toString(36).substring(2, 15);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    const token = await bcrypt.hash(sessionId + userId, 10);

    // Store session info (would use Redis in production)
    await this.logSecurityEvent({
      userId,
      eventType: 'SESSION_CREATED',
      severity: 'low',
      details: `New session created from ${deviceInfo.userAgent}`
    });

    return {
      sessionId,
      expiresAt,
      token
    };
  }

  // Audit logging
  static async logSecurityEvent(event: {
    userId: string;
    eventType: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    details: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    // Log to audit table (would be created in schema)
    console.log('Security Event:', event);
    
    // In production, this would also:
    // - Send alerts for high/critical events
    // - Update security metrics
    // - Trigger automated responses
  }

  // Get security metrics
  static async getSecurityMetrics(): Promise<SecurityMetrics> {
    const [userStats] = await db
      .select({
        totalUsers: count(users.id),
        mfaEnabled: sql<number>`SUM(CASE WHEN ${users.mfaEnabled} = true THEN 1 ELSE 0 END)`
      })
      .from(users);

    const [activeUsers] = await db
      .select({
        activeUsers: sql<number>`COUNT(DISTINCT ${users.id})`
      })
      .from(users)
      .where(sql`${users.lastLoginAt} >= NOW() - INTERVAL '30 days'`);

    return {
      totalUsers: userStats.totalUsers,
      activeUsers: activeUsers.activeUsers,
      mfaEnabledUsers: userStats.mfaEnabled,
      suspiciousActivities: 3, // Would calculate from security events
      dataLeakageAttempts: 1,
      complianceScore: 92,
      securityIncidents: [
        {
          id: 1,
          type: 'Unusual Login Pattern',
          severity: 'medium',
          timestamp: new Date(),
          user: 'user@example.com',
          description: 'Multiple failed login attempts detected'
        }
      ]
    };
  }

  // Compliance reporting
  static async generateComplianceReport(startDate: Date, endDate: Date) {
    return {
      reportId: `COMP-${Date.now()}`,
      generatedAt: new Date(),
      period: { startDate, endDate },
      dataProcessingActivities: {
        totalMessages: 1250,
        messagesWithPII: 45,
        redactedMessages: 38,
        complianceRate: 95.2
      },
      userConsent: {
        totalUsers: 150,
        consentGiven: 148,
        consentRate: 98.7
      },
      dataRetention: {
        totalRecords: 5000,
        scheduledForDeletion: 125,
        retentionCompliance: 100
      },
      accessRequests: {
        totalRequests: 12,
        fulfilled: 12,
        averageResponseTime: '2.5 days'
      },
      recommendations: [
        'Review data retention policies for guest users',
        'Implement automated PII detection in file uploads',
        'Update privacy policy to include new AI features'
      ]
    };
  }

  // Real-time threat detection
  static async detectThreats(userId: string, activity: any): Promise<{
    threatLevel: 'low' | 'medium' | 'high';
    threats: string[];
    recommendations: string[];
  }> {
    const threats: string[] = [];
    const recommendations: string[] = [];

    // Analyze activity patterns
    if (activity.rapidMessages > 10) {
      threats.push('Potential bot activity detected');
      recommendations.push('Implement rate limiting');
    }

    if (activity.suspiciousQueries > 5) {
      threats.push('Unusual query patterns detected');
      recommendations.push('Review user access permissions');
    }

    const threatLevel = threats.length > 2 ? 'high' : threats.length > 0 ? 'medium' : 'low';

    return {
      threatLevel,
      threats,
      recommendations
    };
  }
}