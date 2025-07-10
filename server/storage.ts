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
        title: "Remote Work Policy",
        content: "Our Remote Work Policy allows full-time employees with 6+ months tenure to work remotely up to 3 days per week. Requirements include manager approval, proper home office setup, and availability during core hours (10 AM - 3 PM). Employees must maintain productivity standards and attend required in-person meetings.",
        category: "Work Arrangement",
        fileName: "remote-work-policy.pdf"
      },
      {
        title: "Leave and Time Off Policy",
        content: "Employees accrue paid time off (PTO) based on length of service. New employees receive 15 days annually, increasing to 20 days after 3 years and 25 days after 5 years. Sick leave is separate at 10 days annually. Requests must be submitted at least 2 weeks in advance for non-emergency situations.",
        category: "Time Off",
        fileName: "leave-policy.pdf"
      },
      {
        title: "Health Benefits Overview",
        content: "We offer comprehensive health insurance including medical, dental, and vision coverage. Employees can choose from three plan tiers with varying deductibles and premiums. Company contributes 80% of premium costs. Open enrollment occurs annually in November with coverage starting January 1st.",
        category: "Benefits",
        fileName: "health-benefits.pdf"
      },
      {
        title: "Performance Review Process",
        content: "Annual performance reviews occur in Q1 of each year. The process includes self-assessment, manager evaluation, and peer feedback. Reviews focus on goal achievement, core competencies, and development areas. Salary adjustments and promotions are considered based on performance ratings.",
        category: "Performance",
        fileName: "performance-review.pdf"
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

export const storage = new MemStorage();
