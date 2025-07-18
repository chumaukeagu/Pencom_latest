import { db } from "../db";
import { dataMaskingRules } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import type { UserContext } from "@shared/schema";
import crypto from "crypto";

// Data masking service for sensitive information
export class DataMaskingService {
  // Apply data masking based on user context and field patterns
  static async maskData(
    data: any,
    userContext: UserContext,
    fieldPatterns?: string[]
  ): Promise<any> {
    try {
      // Get masking rules for user's role and department
      const maskingRules = await db
        .select()
        .from(dataMaskingRules)
        .where(
          and(
            eq(dataMaskingRules.roleId, userContext.roleId),
            eq(dataMaskingRules.isActive, true)
          )
        );

      if (!maskingRules.length) {
        return data;
      }

      // Apply masking rules to data
      const maskedData = JSON.parse(JSON.stringify(data));
      
      for (const rule of maskingRules) {
        const pattern = new RegExp(rule.fieldPattern, 'gi');
        this.applyMaskingRule(maskedData, pattern, rule.maskingType);
      }

      return maskedData;
    } catch (error) {
      console.error("Error masking data:", error);
      return data; // Return original data if masking fails
    }
  }

  // Apply specific masking rule to data
  private static applyMaskingRule(
    data: any,
    pattern: RegExp,
    maskingType: string,
    path: string = ""
  ): void {
    if (typeof data === 'object' && data !== null) {
      if (Array.isArray(data)) {
        data.forEach((item, index) => {
          this.applyMaskingRule(item, pattern, maskingType, `${path}[${index}]`);
        });
      } else {
        Object.keys(data).forEach(key => {
          const currentPath = path ? `${path}.${key}` : key;
          
          if (pattern.test(key) || pattern.test(currentPath)) {
            data[key] = this.maskValue(data[key], maskingType);
          } else if (typeof data[key] === 'object') {
            this.applyMaskingRule(data[key], pattern, maskingType, currentPath);
          }
        });
      }
    }
  }

  // Mask individual values based on masking type
  private static maskValue(value: any, maskingType: string): any {
    if (value === null || value === undefined) {
      return value;
    }

    const stringValue = String(value);

    switch (maskingType) {
      case 'redact':
        return '[REDACTED]';
      
      case 'hash':
        return crypto.createHash('sha256').update(stringValue).digest('hex').substring(0, 8);
      
      case 'partial':
        if (stringValue.length <= 4) {
          return '*'.repeat(stringValue.length);
        }
        return stringValue.substring(0, 2) + '*'.repeat(stringValue.length - 4) + stringValue.substring(stringValue.length - 2);
      
      case 'encrypt':
        // Simple encryption for demo - in production, use proper encryption
        return Buffer.from(stringValue).toString('base64');
      
      case 'anonymize':
        // Replace with generic placeholder
        if (typeof value === 'number') {
          return 0;
        }
        return '[ANONYMIZED]';
      
      default:
        return value;
    }
  }

  // Check if field should be masked based on patterns
  static shouldMaskField(fieldName: string, patterns: string[]): boolean {
    return patterns.some(pattern => {
      const regex = new RegExp(pattern, 'gi');
      return regex.test(fieldName);
    });
  }

  // Get masking rules for a specific user
  static async getMaskingRulesForUser(userContext: UserContext) {
    return await db
      .select()
      .from(dataMaskingRules)
      .where(
        and(
          eq(dataMaskingRules.roleId, userContext.roleId),
          eq(dataMaskingRules.isActive, true)
        )
      );
  }
}

// Common sensitive field patterns
export const SENSITIVE_FIELD_PATTERNS = {
  PII: ['ssn', 'social_security', 'phone', 'email', 'address', 'name', 'dob', 'birth_date'],
  FINANCIAL: ['salary', 'wage', 'account', 'card', 'payment', 'bank', 'credit'],
  HEALTH: ['medical', 'health', 'diagnosis', 'treatment', 'medication', 'doctor'],
  SECURITY: ['password', 'token', 'key', 'secret', 'credential', 'auth'],
  CLASSIFICATION: ['confidential', 'secret', 'restricted', 'classified']
};

// Pre-defined masking configurations by security level
export const MASKING_CONFIGS = {
  "basic": {
    patterns: [...SENSITIVE_FIELD_PATTERNS.PII, ...SENSITIVE_FIELD_PATTERNS.SECURITY],
    defaultMaskingType: 'partial'
  },
  "confidential": {
    patterns: [...SENSITIVE_FIELD_PATTERNS.FINANCIAL, ...SENSITIVE_FIELD_PATTERNS.HEALTH],
    defaultMaskingType: 'hash'
  },
  "secret": {
    patterns: [...SENSITIVE_FIELD_PATTERNS.CLASSIFICATION],
    defaultMaskingType: 'redact'
  },
  "top-secret": {
    patterns: [], // Top secret users see everything
    defaultMaskingType: 'none'
  }
};