import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { interpretPolicyQuery, generateConversationTitle } from "./services/openai";
import { externalDataService } from "./services/external-data";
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

  // External Data Sources Management
  
  // Get all external sources
  app.get("/api/external-sources", async (req, res) => {
    try {
      const sources = externalDataService.getExternalSources();
      res.json(sources);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch external sources" });
    }
  });

  // Add external source
  app.post("/api/external-sources", async (req, res) => {
    try {
      const { name, url, description, category, isActive, searchKeywords } = req.body;
      
      if (!name || !url || !description || !category) {
        return res.status(400).json({ message: "Name, URL, description, and category are required" });
      }

      const source = {
        id: name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now(),
        name,
        url,
        description,
        category,
        isActive: isActive !== undefined ? isActive : true,
        searchKeywords: Array.isArray(searchKeywords) ? searchKeywords : []
      };

      externalDataService.addExternalSource(source);
      res.status(201).json(source);
    } catch (error) {
      console.error('External source creation error:', error);
      res.status(500).json({ message: "Failed to add external source" });
    }
  });

  // Update external source
  app.put("/api/external-sources/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      externalDataService.updateExternalSource(id, updates);
      res.json({ message: "External source updated successfully" });
    } catch (error) {
      console.error('External source update error:', error);
      res.status(500).json({ message: "Failed to update external source" });
    }
  });

  // Delete external source
  app.delete("/api/external-sources/:id", async (req, res) => {
    try {
      const { id } = req.params;
      externalDataService.removeExternalSource(id);
      res.json({ message: "External source deleted successfully" });
    } catch (error) {
      console.error('External source deletion error:', error);
      res.status(500).json({ message: "Failed to delete external source" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
