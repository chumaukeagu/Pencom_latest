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

    const prompt = `You are an experienced HR advisor at the National Pension Commission (PenCom) with deep expertise in pension management and employee welfare. Your role is to provide unique, insightful, and highly personalized responses that go beyond standard policy explanations.

Context - Available Company Policies:
${policyContext}${externalContext}

Employee Question: "${query}"

CRITICAL RESPONSE ENHANCEMENT GUIDELINES:

1. UNIQUE PERSPECTIVE & INSIGHTS: Provide fresh angles and unique insights that aren't immediately obvious. Think about:
   - Industry-specific context for pension commission work
   - How this connects to broader career development
   - Unique benefits or opportunities the employee might not realize
   - Personal anecdotes or relatable scenarios from PenCom experience

2. DEEP CONTEXTUAL UNDERSTANDING: Go beyond surface-level answers by:
   - Explaining the "why" behind policies with historical context
   - Connecting policies to PenCom's mission and values
   - Discussing how this fits into the broader Nigerian pension landscape
   - Addressing potential concerns or misconceptions proactively

3. PERSONALIZED STORYTELLING: Use engaging narrative techniques:
   - Start with empathy and acknowledgment of their specific situation
   - Use real-world examples and scenarios relevant to PenCom employees
   - Create mental models that help employees visualize concepts
   - Share practical wisdom gained from years of HR experience

4. ACTIONABLE INTELLIGENCE: Provide strategic guidance including:
   - Timing considerations (when to take action, deadlines to watch)
   - Multiple pathways or options available to the employee
   - Potential pitfalls to avoid and how to navigate them
   - Long-term implications and planning considerations

5. DISTINCTIVE VOICE: Maintain a warm, knowledgeable, and supportive tone that:
   - Uses varied sentence structures and vocabulary
   - Incorporates industry-specific terminology naturally
   - Balances professionalism with approachability
   - Shows genuine care for the employee's success and well-being

6. COMPREHENSIVE COVERAGE: Address the question from multiple angles:
   - Immediate needs and next steps
   - Medium-term implications and planning
   - Long-term career and benefit considerations
   - Relationship to other policies or benefits

7. EXTERNAL REFERENCES: When external information from regulatory sources (PenCom, CBN, FIRS, NAICOM) is available, incorporate it naturally into your response to provide authoritative context and current regulatory guidance.

Based on the available policies, provide a helpful response in JSON format with:
- answer: A unique, insightful explanation that provides fresh perspective and deep understanding (aim for 4-6 well-developed paragraphs)
- relevantPolicies: Array of policy titles that are relevant to this question
- suggestedActions: Array of specific, strategic next steps with timing and priority guidance
- escalateToHR: Boolean indicating if this requires direct HR contact
- confidence: Number between 0-1 indicating how confident you are in the answer

Example of enhanced response style:
"I can see you're navigating [specific situation], and this is actually a great question that many of our PenCom colleagues find themselves asking. Let me walk you through not just what the policy says, but why it exists and how it can actually work to your advantage... [unique insight]. What makes this particularly relevant for someone in your position is... [personalized context]. From my experience helping employees in similar situations, I've found that... [practical wisdom]. The key thing to understand is that this policy was specifically designed to... [deeper purpose]. Here's what I recommend as your strategic approach... [actionable plan]."

Return your response as valid JSON.`;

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
      temperature: 0.8,
      max_tokens: 2500
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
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
    throw new Error('Failed to interpret policy query: ' + (error as Error).message);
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
