import OpenAI from "openai";
import { externalDataService, type ExternalDataResult } from "./external-data";

// Azure OpenAI configuration
const isAzure = process.env.AZURE_OPENAI_ENDPOINT && process.env.AZURE_OPENAI_DEPLOYMENT_NAME;

const openai = new OpenAI({
  apiKey: process.env.AZURE_OPENAI_API_KEY || process.env.OPENAI_API_KEY || "your-api-key-here",
  baseURL: isAzure 
    ? `${process.env.AZURE_OPENAI_ENDPOINT}/openai/deployments/${process.env.AZURE_OPENAI_DEPLOYMENT_NAME}`
    : undefined,
  defaultQuery: isAzure ? { 'api-version': '2024-06-01' } : {},
  defaultHeaders: isAzure 
    ? { 'api-key': process.env.AZURE_OPENAI_API_KEY || process.env.OPENAI_API_KEY || "your-api-key-here" }
    : {},
});

export interface PolicyResponse {
  answer: string;
  relevantPolicies: string[];
  suggestedActions: string[];
  escalateToHR: boolean;
  confidence: number;
  externalSources?: Array<{
    name: string;
    url: string;
    relevantInfo: string;
  }>;
}

export async function interpretPolicyQuery(
  query: string,
  policies: Array<{ title: string; content: string; category: string }>
): Promise<PolicyResponse> {
  try {
    // Search external data sources for additional context
    const externalData = await externalDataService.searchExternalSources(query);
    
    const policyContext = policies.map(p => 
      `**${p.title}** (${p.category}): ${p.content}`
    ).join('\n\n');

    const externalContext = externalData.length > 0 
      ? `\n\nAdditional External Information:\n${externalData.map(data => 
          `**${data.source}**: ${data.content} (Source: ${data.url})`
        ).join('\n\n')}`
      : '';

    const prompt = `You are an HR advisor at PenCom. Answer the question briefly.

Context:
${policyContext}${externalContext}

Question: "${query}"

Return valid JSON with:
{
  "answer": "Brief answer (max 20 words)",
  "relevantPolicies": ["Policy names"],
  "suggestedActions": ["One action"],
  "escalateToHR": false,
  "confidence": 0.8
}`;

    const response = await openai.chat.completions.create({
      model: process.env.AZURE_OPENAI_DEPLOYMENT_NAME || "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an experienced HR advisor at PenCom with deep expertise in pension management and employee relations. Your responses should be unique, insightful, and highly personalized. Always respond with valid JSON in the requested format."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.4,
      max_tokens: 300
    });

    let result;
    try {
      const rawContent = response.choices[0].message.content || '{}';
      result = JSON.parse(rawContent);
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      console.error('Raw response:', response.choices[0].message.content);
      // Return a fallback response that matches the expected format
      result = {
        answer: "I'm having trouble processing your request right now. Please try again.",
        relevantPolicies: [],
        suggestedActions: ["Try rephrasing your question"],
        escalateToHR: false,
        confidence: 0.3
      };
    }
    
    // Ensure arrays are properly initialized
    if (!Array.isArray(result.relevantPolicies)) {
      result.relevantPolicies = [];
    }
    if (!Array.isArray(result.suggestedActions)) {
      result.suggestedActions = [];
    }
    
    return {
      answer: result.answer || "I'm sorry, I couldn't process your question at this time.",
      relevantPolicies: result.relevantPolicies || [],
      suggestedActions: result.suggestedActions || [],
      escalateToHR: result.escalateToHR || false,
      confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      externalSources: externalData.map(data => ({
        name: data.source,
        url: data.url,
        relevantInfo: data.content.substring(0, 200) + '...'
      }))
    };
  } catch (error) {
    console.error('OpenAI API error:', error);
    // Return a fallback response instead of throwing
    return {
      answer: "I'm having trouble processing your request right now. Please try again.",
      relevantPolicies: [],
      suggestedActions: ["Try rephrasing your question"],
      escalateToHR: false,
      confidence: 0.3,
      externalSources: []
    };
  }
}

export async function generateConversationTitle(messages: string[]): Promise<string> {
  try {
    const recentMessages = messages.slice(-3).join('\n');
    
    const response = await openai.chat.completions.create({
      model: process.env.AZURE_OPENAI_DEPLOYMENT_NAME || "gpt-4",
      messages: [
        {
          role: "system",
          content: "Generate a concise, descriptive title (4-6 words) for this HR conversation. Focus on the main topic or question."
        },
        {
          role: "user",
          content: `Generate a title for this HR conversation:\n\n${recentMessages}`
        }
      ],
      temperature: 0.5,
      max_tokens: 20
    });

    return response.choices[0].message.content?.trim() || "HR Conversation";
  } catch (error) {
    console.error('Failed to generate conversation title:', error);
    return "HR Conversation";
  }
}
