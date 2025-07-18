import { db } from "../db";
import { policies } from "@shared/schema";
import { eq, like, or } from "drizzle-orm";
import { EnterpriseAIService } from "./enterprise-ai";

export interface DocumentSummary {
  id: string;
  documentId: number;
  title: string;
  originalLength: number;
  summaryLength: number;
  keyPoints: string[];
  mainTopics: string[];
  actionItems: string[];
  compliance: {
    requirements: string[];
    obligations: string[];
    deadlines: string[];
  };
  relevantDepartments: string[];
  summary: string;
  executiveSummary: string;
  technicalSummary: string;
  confidence: number;
  language: string;
  generatedAt: Date;
  metadata: {
    wordCount: number;
    readingTime: number;
    complexity: 'low' | 'medium' | 'high';
    documentType: string;
    lastUpdated: Date;
  };
}

export interface SummarizationRequest {
  documentId: number;
  summaryType: 'executive' | 'technical' | 'comprehensive' | 'bullet-points' | 'compliance';
  targetLength: 'short' | 'medium' | 'long';
  focusAreas?: string[];
  includeActionItems?: boolean;
  includeCompliance?: boolean;
}

export class DocumentSummarizationService {
  // Get available documents for summarization
  static async getAvailableDocuments(): Promise<Array<{
    id: number;
    title: string;
    category: string;
    fileSize: number;
    uploadedAt: Date;
    wordCount: number;
    canSummarize: boolean;
  }>> {
    const documents = await db.select().from(policies).orderBy(policies.uploadedAt);
    
    return documents.map(doc => ({
      id: doc.id,
      title: doc.title,
      category: doc.category || 'General',
      fileSize: doc.fileSize || 0,
      uploadedAt: doc.uploadedAt,
      wordCount: this.estimateWordCount(doc.content),
      canSummarize: doc.content && doc.content.length > 100
    }));
  }

  // Generate comprehensive document summary
  static async generateDocumentSummary(
    request: SummarizationRequest,
    userContext: { userId: string; departmentId: number; roleId: number }
  ): Promise<DocumentSummary> {
    // Get the document
    const [document] = await db.select().from(policies).where(eq(policies.id, request.documentId));
    
    if (!document) {
      throw new Error('Document not found');
    }

    if (!document.content || document.content.length < 100) {
      throw new Error('Document content is too short to summarize');
    }

    // Generate AI-powered summary
    const aiSummary = await this.generateAISummary(document, request, userContext);
    
    // Extract key information
    const keyPoints = this.extractKeyPoints(document.content);
    const mainTopics = this.extractMainTopics(document.content);
    const actionItems = this.extractActionItems(document.content);
    const compliance = this.extractCompliance(document.content);
    const relevantDepartments = this.identifyRelevantDepartments(document.content);
    
    // Calculate metadata
    const wordCount = this.estimateWordCount(document.content);
    const readingTime = Math.ceil(wordCount / 200); // Average reading speed
    const complexity = this.assessComplexity(document.content);
    
    const summary: DocumentSummary = {
      id: `summary-${document.id}-${Date.now()}`,
      documentId: document.id,
      title: document.title,
      originalLength: document.content.length,
      summaryLength: aiSummary.summary.length,
      keyPoints,
      mainTopics,
      actionItems,
      compliance,
      relevantDepartments,
      summary: aiSummary.summary,
      executiveSummary: aiSummary.executiveSummary,
      technicalSummary: aiSummary.technicalSummary,
      confidence: aiSummary.confidence,
      language: 'en',
      generatedAt: new Date(),
      metadata: {
        wordCount,
        readingTime,
        complexity,
        documentType: document.category || 'Policy',
        lastUpdated: document.uploadedAt
      }
    };

    return summary;
  }

  // Generate AI-powered summary using enterprise AI service
  private static async generateAISummary(
    document: any,
    request: SummarizationRequest,
    userContext: { userId: string; departmentId: number; roleId: number }
  ): Promise<{
    summary: string;
    executiveSummary: string;
    technicalSummary: string;
    confidence: number;
  }> {
    try {
      const prompt = this.buildSummarizationPrompt(document, request);
      
      const response = await EnterpriseAIService.interpretQuery(
        prompt,
        { 
          userId: userContext.userId, 
          departmentId: userContext.departmentId, 
          roleId: userContext.roleId, 
          securityClearance: 'standard', 
          permissions: ['read'] 
        },
        'document-summarization'
      );

      // Parse the AI response
      let parsed;
      try {
        parsed = typeof response.response === 'string' ? JSON.parse(response.response) : response.response;
      } catch (parseError) {
        // Fallback if JSON parsing fails
        parsed = {
          summary: response.response || 'Unable to generate summary',
          executiveSummary: 'Executive summary not available',
          technicalSummary: 'Technical summary not available',
          confidence: 0.5
        };
      }

      return {
        summary: parsed.summary || 'Summary not available',
        executiveSummary: parsed.executiveSummary || 'Executive summary not available',
        technicalSummary: parsed.technicalSummary || 'Technical summary not available',
        confidence: parsed.confidence || 0.7
      };
    } catch (error) {
      console.error('AI summarization failed:', error);
      return {
        summary: 'AI summarization temporarily unavailable. Please try again later.',
        executiveSummary: 'Executive summary not available',
        technicalSummary: 'Technical summary not available',
        confidence: 0.3
      };
    }
  }

  // Build summarization prompt based on request type
  private static buildSummarizationPrompt(document: any, request: SummarizationRequest): string {
    const lengthInstructions = {
      'short': 'Keep the summary concise (200-300 words)',
      'medium': 'Provide a moderate length summary (400-600 words)',
      'long': 'Create a comprehensive summary (800-1200 words)'
    };

    const typeInstructions = {
      'executive': 'Focus on high-level strategic insights, business impact, and key decisions',
      'technical': 'Emphasize technical details, procedures, and implementation aspects',
      'comprehensive': 'Include all important aspects with balanced coverage',
      'bullet-points': 'Structure the summary as clear bullet points',
      'compliance': 'Focus on regulatory requirements, obligations, and compliance aspects'
    };

    let prompt = `
      Please analyze and summarize the following document:
      
      Title: ${document.title}
      Category: ${document.category || 'General'}
      Content Length: ${document.content.length} characters
      
      Document Content:
      ${document.content.substring(0, 8000)} ${document.content.length > 8000 ? '...' : ''}
      
      Instructions:
      - Summary Type: ${typeInstructions[request.summaryType]}
      - Length: ${lengthInstructions[request.targetLength]}
      
      Please provide a JSON response with the following structure:
      {
        "summary": "Main summary text",
        "executiveSummary": "Executive-level summary for leadership",
        "technicalSummary": "Technical details and implementation notes",
        "confidence": 0.85
      }
    `;

    if (request.focusAreas && request.focusAreas.length > 0) {
      prompt += `\n\nFocus Areas: Pay special attention to: ${request.focusAreas.join(', ')}`;
    }

    if (request.includeActionItems) {
      prompt += `\n\nInclude Action Items: Identify and highlight specific action items, deadlines, and responsibilities.`;
    }

    if (request.includeCompliance) {
      prompt += `\n\nCompliance Focus: Emphasize regulatory requirements, compliance obligations, and legal considerations.`;
    }

    return prompt;
  }

  // Extract key points from document content
  private static extractKeyPoints(content: string): string[] {
    const keyPoints = [];
    
    // Look for numbered lists, bullet points, and key phrases
    const patterns = [
      /(\d+\.|\•|\-|\*)\s+([^\.]+\.)/g,
      /(?:key|important|critical|essential|must|shall|required)[^\.]+\./gi,
      /(?:purpose|objective|goal)[^\.]+\./gi
    ];
    
    for (const pattern of patterns) {
      const matches = content.match(pattern);
      if (matches) {
        keyPoints.push(...matches.slice(0, 3).map(match => match.replace(/^(\d+\.|\•|\-|\*)\s*/, '').trim()));
      }
    }
    
    return keyPoints.slice(0, 8); // Limit to 8 key points
  }

  // Extract main topics from document content
  private static extractMainTopics(content: string): string[] {
    const topics = [];
    
    // Look for section headers and key terms
    const headerPatterns = [
      /^#+\s+(.+)$/gm, // Markdown headers
      /^([A-Z][^\.]+):$/gm, // Colon-terminated headers
      /^(\d+\.?\s+[A-Z][^\.]+)$/gm // Numbered sections
    ];
    
    for (const pattern of headerPatterns) {
      const matches = content.match(pattern);
      if (matches) {
        topics.push(...matches.slice(0, 3).map(match => match.replace(/^#+\s*|\d+\.?\s*|:$/g, '').trim()));
      }
    }
    
    // Add common policy topics if not found
    if (topics.length === 0) {
      const commonTopics = ['Policy Overview', 'Procedures', 'Compliance', 'Responsibilities'];
      topics.push(...commonTopics.slice(0, 4));
    }
    
    return topics.slice(0, 6); // Limit to 6 main topics
  }

  // Extract action items from document content
  private static extractActionItems(content: string): string[] {
    const actionItems = [];
    
    // Look for action-oriented phrases
    const actionPatterns = [
      /(?:must|shall|should|required to|responsible for|will|need to)\s+[^\.]+\./gi,
      /(?:action|task|responsibility|deadline|by|before)\s+[^\.]+\./gi
    ];
    
    for (const pattern of actionPatterns) {
      const matches = content.match(pattern);
      if (matches) {
        actionItems.push(...matches.slice(0, 3).map(match => match.trim()));
      }
    }
    
    return actionItems.slice(0, 5); // Limit to 5 action items
  }

  // Extract compliance information
  private static extractCompliance(content: string): {
    requirements: string[];
    obligations: string[];
    deadlines: string[];
  } {
    const requirements = [];
    const obligations = [];
    const deadlines = [];
    
    // Requirements
    const reqMatches = content.match(/(?:requirement|mandatory|compulsory|obligatory)[^\.]+\./gi);
    if (reqMatches) {
      requirements.push(...reqMatches.slice(0, 3).map(match => match.trim()));
    }
    
    // Obligations
    const obligMatches = content.match(/(?:obligation|duty|responsibility|liable)[^\.]+\./gi);
    if (obligMatches) {
      obligations.push(...obligMatches.slice(0, 3).map(match => match.trim()));
    }
    
    // Deadlines
    const deadlineMatches = content.match(/(?:deadline|due|by|before|within|until)\s+[^\.]+\./gi);
    if (deadlineMatches) {
      deadlines.push(...deadlineMatches.slice(0, 3).map(match => match.trim()));
    }
    
    return { requirements, obligations, deadlines };
  }

  // Identify relevant departments based on content
  private static identifyRelevantDepartments(content: string): string[] {
    const departments = [];
    const departmentKeywords = {
      'HR': ['human resources', 'employee', 'staff', 'recruitment', 'payroll', 'benefits'],
      'Finance': ['financial', 'budget', 'accounting', 'audit', 'expense', 'revenue'],
      'IT': ['technology', 'system', 'software', 'network', 'security', 'data'],
      'Legal': ['legal', 'compliance', 'regulation', 'law', 'contract', 'liability'],
      'Operations': ['operations', 'process', 'procedure', 'workflow', 'management']
    };
    
    const lowerContent = content.toLowerCase();
    
    for (const [dept, keywords] of Object.entries(departmentKeywords)) {
      if (keywords.some(keyword => lowerContent.includes(keyword))) {
        departments.push(dept);
      }
    }
    
    return departments.length > 0 ? departments : ['General'];
  }

  // Estimate word count
  private static estimateWordCount(content: string): number {
    if (!content) return 0;
    return content.split(/\s+/).filter(word => word.length > 0).length;
  }

  // Assess document complexity
  private static assessComplexity(content: string): 'low' | 'medium' | 'high' {
    const wordCount = this.estimateWordCount(content);
    const avgWordLength = content.replace(/\s+/g, '').length / wordCount;
    const sentenceCount = content.split(/[.!?]+/).length;
    const avgSentenceLength = wordCount / sentenceCount;
    
    // Simple complexity scoring
    let complexityScore = 0;
    
    if (avgWordLength > 6) complexityScore += 1;
    if (avgSentenceLength > 20) complexityScore += 1;
    if (wordCount > 2000) complexityScore += 1;
    if (content.includes('shall') || content.includes('whereas')) complexityScore += 1;
    
    if (complexityScore >= 3) return 'high';
    if (complexityScore >= 2) return 'medium';
    return 'low';
  }

  // Search documents for summarization
  static async searchDocuments(query: string): Promise<Array<{
    id: number;
    title: string;
    category: string;
    relevance: number;
    snippet: string;
  }>> {
    const documents = await db.select().from(policies).where(
      or(
        like(policies.title, `%${query}%`),
        like(policies.content, `%${query}%`),
        like(policies.category, `%${query}%`)
      )
    );

    return documents.map(doc => ({
      id: doc.id,
      title: doc.title,
      category: doc.category || 'General',
      relevance: this.calculateRelevance(doc, query),
      snippet: this.extractSnippet(doc.content, query)
    })).sort((a, b) => b.relevance - a.relevance);
  }

  // Calculate relevance score for search
  private static calculateRelevance(document: any, query: string): number {
    const lowerQuery = query.toLowerCase();
    const lowerTitle = document.title.toLowerCase();
    const lowerContent = document.content.toLowerCase();
    
    let score = 0;
    
    // Title matches are more important
    if (lowerTitle.includes(lowerQuery)) score += 10;
    
    // Count occurrences in content
    const contentMatches = (lowerContent.match(new RegExp(lowerQuery, 'g')) || []).length;
    score += contentMatches * 2;
    
    // Category matches
    if (document.category && document.category.toLowerCase().includes(lowerQuery)) score += 5;
    
    return score;
  }

  // Extract snippet around query match
  private static extractSnippet(content: string, query: string, maxLength: number = 200): string {
    const lowerContent = content.toLowerCase();
    const lowerQuery = query.toLowerCase();
    const index = lowerContent.indexOf(lowerQuery);
    
    if (index === -1) {
      return content.substring(0, maxLength) + (content.length > maxLength ? '...' : '');
    }
    
    const start = Math.max(0, index - maxLength / 2);
    const end = Math.min(content.length, start + maxLength);
    
    let snippet = content.substring(start, end);
    
    if (start > 0) snippet = '...' + snippet;
    if (end < content.length) snippet = snippet + '...';
    
    return snippet;
  }

  // Get summary history for a document
  static async getSummaryHistory(documentId: number): Promise<Array<{
    id: string;
    summaryType: string;
    targetLength: string;
    generatedAt: Date;
    confidence: number;
  }>> {
    // This would be implemented if we stored summary history in the database
    // For now, return empty array
    return [];
  }
}