import { 
  conversations, 
  messages, 
  policies,
  type Conversation, 
  type Message, 
  type Policy,
  type InsertConversation, 
  type InsertMessage, 
  type InsertPolicy 
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, ilike, or } from "drizzle-orm";

export interface IStorage {
  // Conversations
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  getConversations(): Promise<Conversation[]>;
  getConversation(id: number): Promise<Conversation | undefined>;
  updateConversation(id: number, updates: Partial<Conversation>): Promise<Conversation | undefined>;
  deleteConversation(id: number): Promise<boolean>;

  // Messages
  createMessage(message: InsertMessage): Promise<Message>;
  getMessagesByConversation(conversationId: number): Promise<Message[]>;
  deleteMessagesByConversation(conversationId: number): Promise<boolean>;

  // Policies
  createPolicy(policy: InsertPolicy): Promise<Policy>;
  getPolicies(): Promise<Policy[]>;
  getPolicy(id: number): Promise<Policy | undefined>;
  searchPolicies(query: string): Promise<Policy[]>;
  updatePolicy(id: number, updates: Partial<Policy>): Promise<Policy | undefined>;
  deletePolicy(id: number): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private conversations: Map<number, Conversation> = new Map();
  private messages: Map<number, Message> = new Map();
  private policies: Map<number, Policy> = new Map();
  
  private currentConversationId = 1;
  private currentMessageId = 1;
  private currentPolicyId = 1;

  constructor() {
    // Initialize with some sample policies
    this.initializePolicies();
  }

  private initializePolicies() {
    const samplePolicies = [
      {
        title: "Pension Fund Administration Policy",
        content: "PenCom oversees the administration of pension funds in Nigeria. All Pension Fund Administrators (PFAs) must comply with investment guidelines, maintain minimum capital requirements, and submit monthly reports. Employees contribute 8% of monthly emoluments while employers contribute 10%. Retirement benefits are accessible at age 50 with 10 years of service or upon retirement.",
        category: "Pension Administration",
        fileName: "pension-fund-admin.pdf"
      },
      {
        title: "Employee Leave and Time Off Policy",
        content: "PenCom employees are entitled to 21 working days of annual leave. Maternity leave is 16 weeks for female employees. Paternity leave is 2 weeks for male employees. Sick leave is up to 60 days annually with medical certification. Study leave may be granted for approved professional development programs.",
        category: "Leave Policy",
        fileName: "leave-policy.pdf"
      },
      {
        title: "Staff Benefits and Compensation",
        content: "PenCom provides comprehensive benefits including health insurance, group life insurance, housing allowance, transport allowance, and 13th month salary. Performance bonuses are awarded based on annual appraisals. Professional development support includes training, conferences, and certification programs. Retirement benefits align with the Contributory Pension Scheme.",
        category: "Benefits",
        fileName: "staff-benefits.pdf"
      },
      {
        title: "Regulatory Compliance and Ethics",
        content: "All PenCom staff must adhere to the highest ethical standards and regulatory compliance requirements. Conflicts of interest must be disclosed and managed appropriately. Confidentiality of pension industry information is mandatory. Regular training on regulatory updates and compliance procedures is required for all employees.",
        category: "Compliance",
        fileName: "compliance-ethics.pdf"
      },
      {
        title: "Remote Work and Flexible Arrangements",
        content: "PenCom supports flexible work arrangements including remote work options for eligible positions. Employees may work remotely up to 2 days per week with supervisor approval. Core hours are 10 AM - 3 PM for collaboration. Home office setup must meet security and connectivity standards for handling sensitive pension data.",
        category: "Work Arrangement",
        fileName: "remote-work-policy.pdf"
      },
      {
        title: "Performance Management System",
        content: "PenCom employs a comprehensive performance management system with quarterly reviews and annual appraisals. Key performance indicators align with regulatory objectives and organizational goals. Career development discussions are integrated into performance reviews. Merit-based promotions and salary adjustments are based on performance ratings and competency assessments.",
        category: "Performance",
        fileName: "performance-management.pdf"
      }
    ];

    samplePolicies.forEach(policy => {
      const newPolicy: Policy = {
        id: this.currentPolicyId++,
        ...policy,
        uploadedAt: new Date(),
        updatedAt: new Date()
      };
      this.policies.set(newPolicy.id, newPolicy);
    });
  }

  // Conversation methods
  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const newConversation: Conversation = {
      id: this.currentConversationId++,
      ...conversation,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.conversations.set(newConversation.id, newConversation);
    return newConversation;
  }

  async getConversations(): Promise<Conversation[]> {
    return Array.from(this.conversations.values()).sort((a, b) => 
      b.updatedAt.getTime() - a.updatedAt.getTime()
    );
  }

  async getConversation(id: number): Promise<Conversation | undefined> {
    return this.conversations.get(id);
  }

  async updateConversation(id: number, updates: Partial<Conversation>): Promise<Conversation | undefined> {
    const conversation = this.conversations.get(id);
    if (!conversation) return undefined;
    
    const updatedConversation = {
      ...conversation,
      ...updates,
      updatedAt: new Date()
    };
    this.conversations.set(id, updatedConversation);
    return updatedConversation;
  }

  async deleteConversation(id: number): Promise<boolean> {
    const success = this.conversations.delete(id);
    if (success) {
      await this.deleteMessagesByConversation(id);
    }
    return success;
  }

  // Message methods
  async createMessage(message: InsertMessage): Promise<Message> {
    const newMessage: Message = {
      id: this.currentMessageId++,
      ...message,
      createdAt: new Date()
    };
    this.messages.set(newMessage.id, newMessage);
    return newMessage;
  }

  async getMessagesByConversation(conversationId: number): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(message => message.conversationId === conversationId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async deleteMessagesByConversation(conversationId: number): Promise<boolean> {
    const messagesToDelete = Array.from(this.messages.values())
      .filter(message => message.conversationId === conversationId);
    
    messagesToDelete.forEach(message => {
      this.messages.delete(message.id);
    });
    
    return true;
  }

  // Policy methods
  async createPolicy(policy: InsertPolicy): Promise<Policy> {
    const newPolicy: Policy = {
      id: this.currentPolicyId++,
      ...policy,
      uploadedAt: new Date(),
      updatedAt: new Date()
    };
    this.policies.set(newPolicy.id, newPolicy);
    return newPolicy;
  }

  async getPolicies(): Promise<Policy[]> {
    return Array.from(this.policies.values()).sort((a, b) => 
      b.updatedAt.getTime() - a.updatedAt.getTime()
    );
  }

  async getPolicy(id: number): Promise<Policy | undefined> {
    return this.policies.get(id);
  }

  async searchPolicies(query: string): Promise<Policy[]> {
    const searchTerm = query.toLowerCase();
    return Array.from(this.policies.values()).filter(policy => 
      policy.title.toLowerCase().includes(searchTerm) ||
      policy.content.toLowerCase().includes(searchTerm) ||
      policy.category.toLowerCase().includes(searchTerm)
    );
  }

  async updatePolicy(id: number, updates: Partial<Policy>): Promise<Policy | undefined> {
    const policy = this.policies.get(id);
    if (!policy) return undefined;
    
    const updatedPolicy = {
      ...policy,
      ...updates,
      updatedAt: new Date()
    };
    this.policies.set(id, updatedPolicy);
    return updatedPolicy;
  }

  async deletePolicy(id: number): Promise<boolean> {
    return this.policies.delete(id);
  }
}

export class DatabaseStorage implements IStorage {
  async getConversation(id: number): Promise<Conversation | undefined> {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conversation || undefined;
  }

  async createConversation(insertConversation: InsertConversation): Promise<Conversation> {
    const [conversation] = await db
      .insert(conversations)
      .values(insertConversation)
      .returning();
    return conversation;
  }

  async getConversations(): Promise<Conversation[]> {
    return await db.select().from(conversations).orderBy(desc(conversations.updatedAt));
  }

  async updateConversation(id: number, updates: Partial<Conversation>): Promise<Conversation | undefined> {
    const [conversation] = await db
      .update(conversations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return conversation || undefined;
  }

  async deleteConversation(id: number): Promise<boolean> {
    const result = await db.delete(conversations).where(eq(conversations.id, id));
    await this.deleteMessagesByConversation(id);
    return result.rowCount > 0;
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async getMessagesByConversation(conversationId: number): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
  }

  async deleteMessagesByConversation(conversationId: number): Promise<boolean> {
    const result = await db.delete(messages).where(eq(messages.conversationId, conversationId));
    return true;
  }

  async createPolicy(insertPolicy: InsertPolicy): Promise<Policy> {
    const [policy] = await db
      .insert(policies)
      .values(insertPolicy)
      .returning();
    return policy;
  }

  async getPolicies(): Promise<Policy[]> {
    return await db.select().from(policies).orderBy(desc(policies.updatedAt));
  }

  async getPolicy(id: number): Promise<Policy | undefined> {
    const [policy] = await db.select().from(policies).where(eq(policies.id, id));
    return policy || undefined;
  }

  async searchPolicies(query: string): Promise<Policy[]> {
    return await db
      .select()
      .from(policies)
      .where(
        or(
          ilike(policies.title, `%${query}%`),
          ilike(policies.content, `%${query}%`),
          ilike(policies.category, `%${query}%`)
        )
      )
      .orderBy(desc(policies.updatedAt));
  }

  async updatePolicy(id: number, updates: Partial<Policy>): Promise<Policy | undefined> {
    const [policy] = await db
      .update(policies)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(policies.id, id))
      .returning();
    return policy || undefined;
  }

  async deletePolicy(id: number): Promise<boolean> {
    const result = await db.delete(policies).where(eq(policies.id, id));
    return result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();
