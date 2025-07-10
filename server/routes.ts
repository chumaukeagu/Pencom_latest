import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { interpretPolicyQuery, generateConversationTitle } from "./services/openai";
import { insertConversationSchema, insertMessageSchema, insertPolicySchema } from "@shared/schema";
import multer from "multer";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all conversations
  app.get("/api/conversations", async (req, res) => {
    try {
      const conversations = await storage.getConversations();
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  // Create a new conversation
  app.post("/api/conversations", async (req, res) => {
    try {
      const validatedData = insertConversationSchema.parse(req.body);
      const conversation = await storage.createConversation(validatedData);
      res.status(201).json(conversation);
    } catch (error) {
      res.status(400).json({ message: "Invalid conversation data" });
    }
  });

  // Get messages for a conversation
  app.get("/api/conversations/:id/messages", async (req, res) => {
    try {
      const conversationId = parseInt(req.params.id);
      const messages = await storage.getMessagesByConversation(conversationId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Send a message and get AI response
  app.post("/api/conversations/:id/messages", async (req, res) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { content } = req.body;
      
      if (!content || typeof content !== 'string') {
        return res.status(400).json({ message: "Message content is required" });
      }

      // Save user message
      const userMessage = await storage.createMessage({
        conversationId,
        content,
        isUser: true
      });

      // Get all policies for context
      const policies = await storage.getPolicies();
      
      // Get AI response
      const aiResponse = await interpretPolicyQuery(content, policies);
      
      // Save AI response
      const aiMessage = await storage.createMessage({
        conversationId,
        content: JSON.stringify(aiResponse),
        isUser: false
      });

      // Update conversation title if it's the first message
      const messages = await storage.getMessagesByConversation(conversationId);
      if (messages.length <= 2) {
        const title = await generateConversationTitle([content]);
        await storage.updateConversation(conversationId, { title });
      }

      res.json({
        userMessage,
        aiMessage,
        aiResponse
      });
    } catch (error) {
      console.error('Message sending error:', error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Delete a conversation
  app.delete("/api/conversations/:id", async (req, res) => {
    try {
      const conversationId = parseInt(req.params.id);
      const success = await storage.deleteConversation(conversationId);
      
      if (success) {
        res.json({ message: "Conversation deleted successfully" });
      } else {
        res.status(404).json({ message: "Conversation not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete conversation" });
    }
  });

  // Get all policies
  app.get("/api/policies", async (req, res) => {
    try {
      const policies = await storage.getPolicies();
      res.json(policies);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch policies" });
    }
  });

  // Search policies
  app.get("/api/policies/search", async (req, res) => {
    try {
      const { q } = req.query;
      if (!q || typeof q !== 'string') {
        return res.status(400).json({ message: "Search query is required" });
      }
      
      const policies = await storage.searchPolicies(q);
      res.json(policies);
    } catch (error) {
      res.status(500).json({ message: "Failed to search policies" });
    }
  });

  // Upload policy document
  app.post("/api/policies/upload", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { title, category } = req.body;
      if (!title || !category) {
        return res.status(400).json({ message: "Title and category are required" });
      }

      // In a real app, you'd parse the document content here
      // For now, we'll use a placeholder
      const content = `Policy content from ${req.file.originalname}. This would contain the actual parsed document content in a production application.`;

      const policy = await storage.createPolicy({
        title,
        content,
        category,
        fileName: req.file.originalname
      });

      res.status(201).json(policy);
    } catch (error) {
      console.error('Policy upload error:', error);
      res.status(500).json({ message: "Failed to upload policy" });
    }
  });

  // Get policy by ID
  app.get("/api/policies/:id", async (req, res) => {
    try {
      const policyId = parseInt(req.params.id);
      const policy = await storage.getPolicy(policyId);
      
      if (policy) {
        res.json(policy);
      } else {
        res.status(404).json({ message: "Policy not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch policy" });
    }
  });

  // Delete policy
  app.delete("/api/policies/:id", async (req, res) => {
    try {
      const policyId = parseInt(req.params.id);
      const success = await storage.deletePolicy(policyId);
      
      if (success) {
        res.json({ message: "Policy deleted successfully" });
      } else {
        res.status(404).json({ message: "Policy not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete policy" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
