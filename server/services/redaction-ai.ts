import nlp from 'compromise';
import natural from 'natural';
import validator from 'validator';
import { v4 as uuidv4 } from 'uuid';
import CryptoJS from 'crypto-js';
import { franc } from 'franc';

export interface RedactionRule {
  id: string;
  name: string;
  pattern: string;
  type: 'regex' | 'ner' | 'predefined';
  category: 'pii' | 'phi' | 'financial' | 'custom';
  industry?: string;
  department?: string;
  priority: number;
  enabled: boolean;
  maskingFormat: 'redacted' | 'masked' | 'generic' | 'partial';
  customMask?: string;
  confidence?: number;
}

export interface RedactionResult {
  id: string;
  originalText: string;
  redactedText: string;
  entities: DetectedEntity[];
  confidence: number;
  language: string;
  timestamp: Date;
  userId?: string;
  auditLog: AuditEntry[];
}

export interface DetectedEntity {
  text: string;
  type: string;
  category: 'pii' | 'phi' | 'financial' | 'custom';
  start: number;
  end: number;
  confidence: number;
  redactedValue: string;
  ruleId: string;
}

export interface AuditEntry {
  id: string;
  action: 'detect' | 'redact' | 'override' | 'approve';
  userId?: string;
  timestamp: Date;
  originalValue?: string;
  redactedValue?: string;
  reason?: string;
  confidence: number;
}

export interface RedactionConfig {
  userId?: string;
  userRole?: string;
  department?: string;
  industry?: string;
  strictMode: boolean;
  allowOverrides: boolean;
  auditLevel: 'minimal' | 'standard' | 'comprehensive';
  languages: string[];
  confidenceThreshold: number;
}

export class RedactionAIService {
  private static defaultRules: RedactionRule[] = [
    // PII Rules
    {
      id: 'email-detection',
      name: 'Email Address Detection',
      pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
      type: 'regex',
      category: 'pii',
      priority: 1,
      enabled: true,
      maskingFormat: 'generic',
      customMask: '[EMAIL]'
    },
    {
      id: 'phone-detection',
      name: 'Phone Number Detection',
      pattern: '(?:\\+?1[-. ]?)?\\(?([0-9]{3})\\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})',
      type: 'regex',
      category: 'pii',
      priority: 1,
      enabled: true,
      maskingFormat: 'masked',
      customMask: '***-***-####'
    },
    {
      id: 'ssn-detection',
      name: 'Social Security Number',
      pattern: '\\b\\d{3}-?\\d{2}-?\\d{4}\\b',
      type: 'regex',
      category: 'pii',
      priority: 1,
      enabled: true,
      maskingFormat: 'partial',
      customMask: '***-**-{last4}'
    },
    {
      id: 'credit-card-detection',
      name: 'Credit Card Number',
      pattern: '\\b(?:\\d{4}[-\\s]?){3}\\d{4}\\b',
      type: 'regex',
      category: 'financial',
      priority: 1,
      enabled: true,
      maskingFormat: 'partial',
      customMask: '****-****-****-{last4}'
    },
    {
      id: 'ip-address-detection',
      name: 'IP Address Detection',
      pattern: '\\b(?:[0-9]{1,3}\\.){3}[0-9]{1,3}\\b',
      type: 'regex',
      category: 'pii',
      priority: 2,
      enabled: true,
      maskingFormat: 'generic',
      customMask: '[IP_ADDRESS]'
    },
    // PHI Rules
    {
      id: 'medical-record-number',
      name: 'Medical Record Number',
      pattern: '(?:MRN|Medical Record|Patient ID)[:\\s]*([A-Z0-9]{6,12})',
      type: 'regex',
      category: 'phi',
      priority: 1,
      enabled: true,
      maskingFormat: 'generic',
      customMask: '[MEDICAL_RECORD]'
    },
    {
      id: 'insurance-policy',
      name: 'Insurance Policy Number',
      pattern: '(?:Policy|Insurance)[:\\s#]*([A-Z0-9]{8,15})',
      type: 'regex',
      category: 'phi',
      priority: 1,
      enabled: true,
      maskingFormat: 'partial',
      customMask: '****-{last4}'
    },
    // Financial Rules
    {
      id: 'bank-account',
      name: 'Bank Account Number',
      pattern: '(?:Account|Acct)[:\\s#]*([0-9]{8,17})',
      type: 'regex',
      category: 'financial',
      priority: 1,
      enabled: true,
      maskingFormat: 'partial',
      customMask: '****-{last4}'
    },
    {
      id: 'salary-detection',
      name: 'Salary Information',
      pattern: '\\$[\\d,]+(?:\\.\\d{2})?\\s*(?:per|/)?\\s*(?:year|month|hour|annually)',
      type: 'regex',
      category: 'financial',
      priority: 2,
      enabled: true,
      maskingFormat: 'generic',
      customMask: '[SALARY]'
    }
  ];

  private rules: RedactionRule[];
  private auditEntries: AuditEntry[] = [];

  constructor(customRules: RedactionRule[] = []) {
    this.rules = [...RedactionAIService.defaultRules, ...customRules];
  }

  /**
   * Main redaction function that processes text based on configuration
   */
  async redactText(
    text: string, 
    config: RedactionConfig = {
      strictMode: true,
      allowOverrides: false,
      auditLevel: 'standard',
      languages: ['en'],
      confidenceThreshold: 0.7
    }
  ): Promise<RedactionResult> {
    const id = uuidv4();
    const timestamp = new Date();
    
    // Detect language
    const detectedLanguage = this.detectLanguage(text);
    
    // Apply NER detection
    const nerEntities = await this.detectNamedEntities(text, config);
    
    // Apply regex-based detection
    const regexEntities = await this.detectRegexPatterns(text, config);
    
    // Apply predefined pattern detection
    const predefinedEntities = await this.detectPredefinedPatterns(text, config);
    
    // Combine all detected entities
    const allEntities = [...nerEntities, ...regexEntities, ...predefinedEntities];
    
    // Filter by confidence threshold
    const filteredEntities = allEntities.filter(entity => 
      entity.confidence >= config.confidenceThreshold
    );
    
    // Sort by position (reverse order for proper replacement)
    filteredEntities.sort((a, b) => b.start - a.start);
    
    // Apply redaction
    const redactedText = this.applyRedaction(text, filteredEntities, config);
    
    // Calculate overall confidence
    const overallConfidence = filteredEntities.length > 0 
      ? filteredEntities.reduce((sum, entity) => sum + entity.confidence, 0) / filteredEntities.length
      : 1.0;
    
    // Create audit entries
    const auditEntries = this.createAuditEntries(filteredEntities, config);
    this.auditEntries.push(...auditEntries);
    
    return {
      id,
      originalText: text,
      redactedText,
      entities: filteredEntities,
      confidence: overallConfidence,
      language: detectedLanguage,
      timestamp,
      userId: config.userId,
      auditLog: auditEntries
    };
  }

  /**
   * Detect language of the text
   */
  private detectLanguage(text: string): string {
    try {
      const detected = franc(text);
      return detected === 'und' ? 'en' : detected;
    } catch (error) {
      return 'en'; // Default to English
    }
  }

  /**
   * Named Entity Recognition using compromise.js
   */
  private async detectNamedEntities(text: string, config: RedactionConfig): Promise<DetectedEntity[]> {
    const entities: DetectedEntity[] = [];
    const doc = nlp(text);
    
    // Detect people names
    const people = doc.people().json();
    people.forEach((person: any) => {
      entities.push({
        text: person.text,
        type: 'person_name',
        category: 'pii',
        start: person.offset?.start || 0,
        end: person.offset?.end || person.text.length,
        confidence: 0.9,
        redactedValue: this.applyMasking(person.text, 'generic', '[NAME]'),
        ruleId: 'ner-person'
      });
    });
    
    // Detect places
    const places = doc.places().json();
    places.forEach((place: any) => {
      entities.push({
        text: place.text,
        type: 'location',
        category: 'pii',
        start: place.offset?.start || 0,
        end: place.offset?.end || place.text.length,
        confidence: 0.8,
        redactedValue: this.applyMasking(place.text, 'generic', '[LOCATION]'),
        ruleId: 'ner-location'
      });
    });
    
    // Detect organizations
    const organizations = doc.organizations().json();
    organizations.forEach((org: any) => {
      entities.push({
        text: org.text,
        type: 'organization',
        category: 'pii',
        start: org.offset?.start || 0,
        end: org.offset?.end || org.text.length,
        confidence: 0.7,
        redactedValue: this.applyMasking(org.text, 'generic', '[ORGANIZATION]'),
        ruleId: 'ner-organization'
      });
    });
    
    return entities;
  }

  /**
   * Detect patterns using regular expressions
   */
  private detectRegexPatterns(text: string, config: RedactionConfig): Promise<DetectedEntity[]> {
    return new Promise((resolve) => {
      const entities: DetectedEntity[] = [];
      
      const applicableRules = this.rules.filter(rule => 
        rule.enabled && 
        rule.type === 'regex' &&
        this.isRuleApplicable(rule, config)
      );
      
      applicableRules.forEach(rule => {
        const regex = new RegExp(rule.pattern, 'gi');
        let match;
        
        while ((match = regex.exec(text)) !== null) {
          const detectedText = match[0];
          const redactedValue = this.applyMasking(
            detectedText, 
            rule.maskingFormat, 
            rule.customMask
          );
          
          entities.push({
            text: detectedText,
            type: rule.name.toLowerCase().replace(/\s+/g, '_'),
            category: rule.category,
            start: match.index,
            end: match.index + detectedText.length,
            confidence: rule.confidence || 0.9,
            redactedValue,
            ruleId: rule.id
          });
        }
      });
      
      resolve(entities);
    });
  }

  /**
   * Detect predefined patterns using validator library
   */
  private detectPredefinedPatterns(text: string, config: RedactionConfig): Promise<DetectedEntity[]> {
    return new Promise((resolve) => {
      const entities: DetectedEntity[] = [];
      
      // Enhanced pattern detection with better position tracking
      let currentIndex = 0;
      
      // Email pattern detection
      const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
      let emailMatch;
      while ((emailMatch = emailRegex.exec(text)) !== null) {
        const rule = this.rules.find(r => r.id === 'email-detection');
        entities.push({
          text: emailMatch[0],
          type: 'email',
          category: 'pii',
          start: emailMatch.index,
          end: emailMatch.index + emailMatch[0].length,
          confidence: 0.95,
          redactedValue: rule ? this.applyMasking(emailMatch[0], rule.maskingFormat, rule.customMask) : '[EMAIL]',
          ruleId: 'email-detection'
        });
      }
      
      // Phone number pattern detection
      const phoneRegex = /\b(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}\b/g;
      let phoneMatch;
      while ((phoneMatch = phoneRegex.exec(text)) !== null) {
        const rule = this.rules.find(r => r.id === 'phone-detection');
        entities.push({
          text: phoneMatch[0],
          type: 'phone',
          category: 'pii',
          start: phoneMatch.index,
          end: phoneMatch.index + phoneMatch[0].length,
          confidence: 0.9,
          redactedValue: rule ? this.applyMasking(phoneMatch[0], rule.maskingFormat, rule.customMask) : '[PHONE]',
          ruleId: 'phone-detection'
        });
      }
      
      // SSN pattern detection
      const ssnRegex = /\b\d{3}-\d{2}-\d{4}\b/g;
      let ssnMatch;
      while ((ssnMatch = ssnRegex.exec(text)) !== null) {
        const rule = this.rules.find(r => r.id === 'ssn-detection');
        entities.push({
          text: ssnMatch[0],
          type: 'ssn',
          category: 'pii',
          start: ssnMatch.index,
          end: ssnMatch.index + ssnMatch[0].length,
          confidence: 0.95,
          redactedValue: rule ? this.applyMasking(ssnMatch[0], rule.maskingFormat, rule.customMask) : 'XXX-XX-XXXX',
          ruleId: 'ssn-detection'
        });
      }
      
      // URL validation using regex (more reliable than word-by-word)
      const urlRegex = /https?:\/\/[^\s]+/g;
      let urlMatch;
      while ((urlMatch = urlRegex.exec(text)) !== null) {
        entities.push({
          text: urlMatch[0],
          type: 'url',
          category: 'pii',
          start: urlMatch.index,
          end: urlMatch.index + urlMatch[0].length,
          confidence: 0.9,
          redactedValue: '[URL]',
          ruleId: 'predefined-url'
        });
      }
      
      // Credit card detection with improved regex
      const ccRegex = /\b(?:\d{4}[-\s]?){3}\d{4}\b/g;
      let ccMatch;
      while ((ccMatch = ccRegex.exec(text)) !== null) {
        const rule = this.rules.find(r => r.id === 'credit-card-detection');
        entities.push({
          text: ccMatch[0],
          type: 'credit_card',
          category: 'financial',
          start: ccMatch.index,
          end: ccMatch.index + ccMatch[0].length,
          confidence: 0.95,
          redactedValue: rule ? this.applyMasking(ccMatch[0], rule.maskingFormat, rule.customMask) : '****-****-****-' + ccMatch[0].slice(-4),
          ruleId: 'credit-card-detection'
        });
      }
      
      resolve(entities);
    });
  }

  /**
   * Fix word-by-word validation patterns
   */
  private detectWordPatterns(text: string, config: RedactionConfig): DetectedEntity[] {
    const entities: DetectedEntity[] = [];
    const words = text.split(/\s+/);
    let currentIndex = 0;
    
    words.forEach(word => {
      const cleanWord = word.replace(/[^\w@.-]/g, '');
      
      // IP Address validation
      if (validator.isIP(cleanWord)) {
        entities.push({
          text: word,
          type: 'ip_address',
          category: 'pii',
          start: currentIndex,
          end: currentIndex + word.length,
          confidence: 0.95,
          redactedValue: '[IP_ADDRESS]',
          ruleId: 'predefined-ip'
        });
      }
      
      currentIndex += word.length + 1; // +1 for space
    });
    
    return entities;
  }

  /**
   * Check if a rule is applicable based on configuration
   */
  private isRuleApplicable(rule: RedactionRule, config: RedactionConfig): boolean {
    if (rule.industry && config.industry && rule.industry !== config.industry) {
      return false;
    }
    
    if (rule.department && config.department && rule.department !== config.department) {
      return false;
    }
    
    return true;
  }

  /**
   * Apply masking based on format type
   */
  private applyMasking(
    text: string, 
    format: 'redacted' | 'masked' | 'generic' | 'partial', 
    customMask?: string
  ): string {
    switch (format) {
      case 'redacted':
        return '[REDACTED]';
      
      case 'generic':
        return customMask || '[REDACTED]';
      
      case 'masked':
        if (customMask) {
          return customMask.replace(/#/g, '*');
        }
        return '*'.repeat(Math.min(text.length, 8));
      
      case 'partial':
        if (customMask && customMask.includes('{last4}')) {
          const last4 = text.slice(-4);
          return customMask.replace('{last4}', last4);
        }
        const visibleChars = Math.min(4, Math.floor(text.length / 2));
        const hiddenChars = text.length - visibleChars;
        return '*'.repeat(hiddenChars) + text.slice(-visibleChars);
      
      default:
        return '[REDACTED]';
    }
  }

  /**
   * Apply redaction to text
   */
  private applyRedaction(
    text: string, 
    entities: DetectedEntity[], 
    config: RedactionConfig
  ): string {
    let redactedText = text;
    
    // Sort entities by start position in reverse order to avoid position shifting
    const sortedEntities = [...entities].sort((a, b) => b.start - a.start);
    
    sortedEntities.forEach(entity => {
      // Ensure the entity has a redacted value
      if (!entity.redactedValue) {
        // Apply default redaction based on type
        const rule = this.rules.find(r => r.id === entity.ruleId);
        entity.redactedValue = rule 
          ? this.applyMasking(entity.text, rule.maskingFormat, rule.customMask)
          : '[REDACTED]';
      }
      
      // Validate entity positions and apply redaction
      if (entity.start >= 0 && entity.end <= redactedText.length && entity.start < entity.end) {
        const before = redactedText.substring(0, entity.start);
        const after = redactedText.substring(entity.end);
        redactedText = before + entity.redactedValue + after;
      }
    });
    
    return redactedText;
  }

  /**
   * Create audit entries for detected entities
   */
  private createAuditEntries(
    entities: DetectedEntity[], 
    config: RedactionConfig
  ): AuditEntry[] {
    return entities.map(entity => ({
      id: uuidv4(),
      action: 'redact',
      userId: config.userId,
      timestamp: new Date(),
      originalValue: config.auditLevel === 'comprehensive' ? entity.text : undefined,
      redactedValue: entity.redactedValue,
      reason: `Detected ${entity.type} with ${(entity.confidence * 100).toFixed(1)}% confidence`,
      confidence: entity.confidence
    }));
  }

  /**
   * Add custom redaction rule
   */
  addRule(rule: RedactionRule): void {
    this.rules.push(rule);
  }

  /**
   * Remove redaction rule
   */
  removeRule(ruleId: string): void {
    this.rules = this.rules.filter(rule => rule.id !== ruleId);
  }

  /**
   * Update redaction rule
   */
  updateRule(ruleId: string, updates: Partial<RedactionRule>): void {
    const ruleIndex = this.rules.findIndex(rule => rule.id === ruleId);
    if (ruleIndex !== -1) {
      this.rules[ruleIndex] = { ...this.rules[ruleIndex], ...updates };
    }
  }

  /**
   * Get all rules
   */
  getRules(): RedactionRule[] {
    return [...this.rules];
  }

  /**
   * Get audit log
   */
  getAuditLog(): AuditEntry[] {
    return [...this.auditEntries];
  }

  /**
   * Clear audit log
   */
  clearAuditLog(): void {
    this.auditEntries = [];
  }

  /**
   * Export rules to JSON
   */
  exportRules(): string {
    return JSON.stringify(this.rules, null, 2);
  }

  /**
   * Import rules from JSON
   */
  importRules(rulesJson: string): void {
    try {
      const importedRules = JSON.parse(rulesJson) as RedactionRule[];
      this.rules = [...RedactionAIService.defaultRules, ...importedRules];
    } catch (error) {
      throw new Error('Invalid rules JSON format');
    }
  }

  /**
   * Analyze text without redacting (for preview/testing)
   */
  async analyzeText(text: string, config: RedactionConfig): Promise<DetectedEntity[]> {
    const nerEntities = await this.detectNamedEntities(text, config);
    const regexEntities = await this.detectRegexPatterns(text, config);
    const predefinedEntities = await this.detectPredefinedPatterns(text, config);
    
    const allEntities = [...nerEntities, ...regexEntities, ...predefinedEntities];
    
    return allEntities.filter(entity => 
      entity.confidence >= config.confidenceThreshold
    );
  }

  /**
   * Generate compliance report
   */
  generateComplianceReport(): {
    totalRedactions: number;
    byCategory: Record<string, number>;
    byConfidence: Record<string, number>;
    averageConfidence: number;
    recentActivity: AuditEntry[];
  } {
    const categoryCount: Record<string, number> = {};
    const confidenceRanges: Record<string, number> = {
      'high (90-100%)': 0,
      'medium (70-89%)': 0,
      'low (50-69%)': 0
    };
    
    let totalConfidence = 0;
    
    this.auditEntries.forEach(entry => {
      // Count by confidence ranges
      if (entry.confidence >= 0.9) {
        confidenceRanges['high (90-100%)']++;
      } else if (entry.confidence >= 0.7) {
        confidenceRanges['medium (70-89%)']++;
      } else {
        confidenceRanges['low (50-69%)']++;
      }
      
      totalConfidence += entry.confidence;
    });
    
    const averageConfidence = this.auditEntries.length > 0 
      ? totalConfidence / this.auditEntries.length 
      : 0;
    
    return {
      totalRedactions: this.auditEntries.length,
      byCategory: categoryCount,
      byConfidence: confidenceRanges,
      averageConfidence,
      recentActivity: this.auditEntries.slice(-10)
    };
  }

  /**
   * Get redaction statistics
   */
  async getRedactionStatistics(): Promise<any> {
    return {
      totalRedactions: this.auditEntries.length,
      activeRules: this.rules.filter(r => r.enabled).length,
      totalRules: this.rules.length,
      redactionsByTimeframe: {
        lastDay: this.auditEntries.filter(entry => 
          new Date(entry.timestamp).getTime() > Date.now() - 24 * 60 * 60 * 1000
        ).length,
        lastWeek: this.auditEntries.filter(entry => 
          new Date(entry.timestamp).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
        ).length,
        lastMonth: this.auditEntries.filter(entry => 
          new Date(entry.timestamp).getTime() > Date.now() - 30 * 24 * 60 * 60 * 1000
        ).length
      }
    };
  }

  /**
   * Get compliance report
   */
  async getComplianceReport(): Promise<any> {
    const confidenceRanges = {
      'High (90-100%)': 0,
      'Good (70-89%)': 0,
      'Medium (50-69%)': 0,
      'Low (<50%)': 0
    };

    this.auditEntries.forEach(entry => {
      if (entry.confidence >= 0.9) confidenceRanges['High (90-100%)']++;
      else if (entry.confidence >= 0.7) confidenceRanges['Good (70-89%)']++;
      else if (entry.confidence >= 0.5) confidenceRanges['Medium (50-69%)']++;
      else confidenceRanges['Low (<50%)']++;
    });

    return {
      totalRedactions: this.auditEntries.length,
      averageConfidence: this.auditEntries.length > 0 
        ? this.auditEntries.reduce((sum, entry) => sum + entry.confidence, 0) / this.auditEntries.length
        : 0,
      recentActivity: this.auditEntries.slice(-10),
      byConfidence: confidenceRanges
    };
  }

  /**
   * Get redaction rules
   */
  async getRedactionRules(): Promise<RedactionRule[]> {
    return this.rules;
  }

  /**
   * Add redaction rule
   */
  async addRedactionRule(ruleData: Partial<RedactionRule>): Promise<RedactionRule> {
    const rule: RedactionRule = {
      id: uuidv4(),
      name: ruleData.name || 'Untitled Rule',
      pattern: ruleData.pattern || '',
      type: ruleData.type || 'regex',
      category: ruleData.category || 'custom',
      priority: ruleData.priority || 1,
      enabled: ruleData.enabled !== undefined ? ruleData.enabled : true,
      maskingFormat: ruleData.maskingFormat || 'redacted',
      customMask: ruleData.customMask,
      confidence: ruleData.confidence || 0.8,
      industry: ruleData.industry,
      department: ruleData.department
    };

    this.rules.push(rule);
    return rule;
  }

  /**
   * Update redaction rule
   */
  async updateRedactionRule(id: string, updates: Partial<RedactionRule>): Promise<RedactionRule | null> {
    const ruleIndex = this.rules.findIndex(r => r.id === id);
    if (ruleIndex === -1) return null;

    this.rules[ruleIndex] = {
      ...this.rules[ruleIndex],
      ...updates,
      id
    };

    return this.rules[ruleIndex];
  }

  /**
   * Delete redaction rule
   */
  async deleteRedactionRule(id: string): Promise<boolean> {
    const ruleIndex = this.rules.findIndex(r => r.id === id);
    if (ruleIndex === -1) return false;

    this.rules.splice(ruleIndex, 1);
    return true;
  }
}