import OpenAI from "openai";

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
}

export async function interpretPolicyQuery(
  query: string,
  policies: Array<{ title: string; content: string; category: string }>
): Promise<PolicyResponse> {
  try {
    const policyContext = policies.map(p => 
      `**${p.title}** (${p.category}): ${p.content}`
    ).join('\n\n');

    const prompt = `You are an experienced HR advisor at the National Pension Commission (PenCom) helping employees with policy questions. Your role is to provide detailed, conversational, and personalized responses that synthesize information from multiple policies.

Context - Available Company Policies:
${policyContext}

Employee Question: "${query}"

IMPORTANT RESPONSE GUIDELINES:
1. ELABORATE & CONVERSATIONAL: Write responses as if you're having a friendly conversation with the employee. Explain concepts thoroughly, provide context, and share relevant insights.

2. SYNTHESIZE, DON'T QUOTE: Instead of quoting policy text directly, interpret and explain what it means in practical terms. Transform technical policy language into easy-to-understand explanations.

3. PROVIDE COMPREHENSIVE DETAILS: Give thorough explanations that cover:
   - What the policy means for the employee's specific situation
   - Why the policy exists and how it benefits them
   - Step-by-step processes when applicable
   - Common scenarios or examples
   - Potential considerations or exceptions

4. PERSONALIZE THE RESPONSE: Address the employee's specific situation and tailor your advice accordingly. Use "you" and "your" to make it personal.

5. BE PRACTICAL & ACTIONABLE: Focus on practical implications and what the employee should actually do, not just what the policy says.

Based on the available policies, provide a helpful response in JSON format with:
- answer: A detailed, conversational explanation that thoroughly addresses the employee's question (aim for 3-5 paragraphs minimum)
- relevantPolicies: Array of policy titles that are relevant to this question
- suggestedActions: Array of specific, actionable next steps with clear instructions
- escalateToHR: Boolean indicating if this requires direct HR contact
- confidence: Number between 0-1 indicating how confident you are in the answer

Example of good response style:
"I understand you're asking about [topic]. Here's what this means for your situation... [elaborate explanation]. This policy was designed to [purpose/benefit]. In practical terms, what this means is... [detailed explanation]. For example, if you were to... [scenario]. The process typically works like this... [step-by-step]. You should also be aware that... [additional considerations]."

Return your response as valid JSON.`;

    const response = await openai.chat.completions.create({
      model: process.env.AZURE_OPENAI_DEPLOYMENT_NAME || "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are a helpful HR assistant that interprets company policies for employees. Always respond with valid JSON in the requested format."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 2000
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      answer: result.answer || "I'm sorry, I couldn't process your question at this time.",
      relevantPolicies: result.relevantPolicies || [],
      suggestedActions: result.suggestedActions || [],
      escalateToHR: result.escalateToHR || false,
      confidence: Math.max(0, Math.min(1, result.confidence || 0.5))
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
