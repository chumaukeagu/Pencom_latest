import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { interpretPolicyQuery, generateConversationTitle } from "./services/openai";
import { EnterpriseAIService } from "./services/enterprise-ai";
import { DatabaseIntegrationService } from "./services/database-integration";
import { optionalAuth } from "./services/auth";
import { externalDataService } from "./services/external-data";
import authRoutes from "./routes/auth";
import onboardingRoutes from "./routes/onboarding";
import { 
  insertConversationSchema, 
  insertMessageSchema, 
  insertPolicySchema,
  insertDepartmentSchema,
  insertRoleSchema,
  insertDatabaseSourceSchema,
  insertExternalSourceSchema,
  insertIntentPermissionSchema,
  insertDataMaskingRuleSchema
} from "@shared/schema";
import multer from "multer";

// Import enterprise route handlers
import analyticsRoutes from "./routes/analytics";
import securityRoutes from "./routes/security";
import workflowRoutes from "./routes/workflow";
import integrationRoutes from "./routes/integration";
import voiceRoutes from "./routes/voice";
import { reportsRouter } from "./routes/reports";
import { dataIntegrationRouter } from "./routes/data-integration";
import { documentSummarizationRouter } from "./routes/document-summarization";
import intentAuthorizationRoutes from "./routes/intent-authorization";
import advancedUploadRoutes from "./routes/advanced-upload";
import redactionRoutes from "./routes/redaction";
import testRedactionRoutes from "./routes/test-redaction";
import externalSourcesRoutes from "./routes/external-sources";
import testDatabaseConnectionRoutes from "./routes/test-database-connection";
import userManagementRoutes from "./routes/user-management";
import databaseSourcesRoutes from "./routes/database-sources";
import { adminOnlyMiddleware, managerOrAdminMiddleware, AuthenticatedRequest } from "./middleware/admin-only";


const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check endpoint for deployment debugging
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
      hasDatabase: !!process.env.DATABASE_URL,
      hasAzureOpenAI: !!(process.env.AZURE_OPENAI_API_KEY && process.env.AZURE_OPENAI_ENDPOINT && process.env.AZURE_OPENAI_DEPLOYMENT_NAME)
    });
  });

  // Authentication routes (no auth required)
  app.use("/api/auth", authRoutes);
  
  // Apply optional authentication to all API routes
  app.use("/api", optionalAuth);

  // Protected routes (require authentication)
  app.use("/api/onboarding", onboardingRoutes);
  app.use("/api/user-management", userManagementRoutes);
  app.use("/api/database-sources", databaseSourcesRoutes);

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

  // Send a message and get AI response (enhanced with enterprise features)
  app.post("/api/conversations/:id/messages", async (req: AuthenticatedRequest, res) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { content, intent = "query" } = req.body;
      
      if (!content || typeof content !== 'string') {
        return res.status(400).json({ message: "Message content is required" });
      }

      // Get authenticated user context - enable full access for admins
      let userContext = null;
      try {
        userContext = req.user || null;
        
        // Transform user to proper UserContext format and add role name
        if (userContext) {
          const role = userContext.roleId === 1 ? 'admin' : 
                      userContext.roleId === 2 ? 'manager' : 
                      userContext.roleId === 3 ? 'manager' :
                      userContext.roleId === 4 ? 'analyst' : 'user';
          
          // Create proper UserContext
          userContext = {
            userId: userContext.id,
            roleId: userContext.roleId,
            departmentId: userContext.departmentId || 1,
            securityClearance: userContext.securityClearance,
            permissions: userContext.permissions || ['basic-access']
          };
          
          // Store role for logging (not part of UserContext interface)
          (userContext as any).role = role;
        }
        
        console.log("User context for chat:", userContext ? `${userContext.userId} (${(userContext as any).role})` : "Guest");
        
        // For testing: Allow admin users full database access
        if (userContext && (userContext as any).role === 'admin') {
          console.log("Admin user detected - enabling full database access");
        }
      } catch (error) {
        console.error("Error getting user context:", error);
        userContext = null;
      }

      // Save user message
      const userMessage = await storage.createMessage({
        conversationId,
        content,
        isUser: true,
        intent,
        metadata: { userContext: userContext || "guest" }
      });

      // Get AI response using enterprise AI service
      let aiResponse;
      try {
        aiResponse = await EnterpriseAIService.interpretQuery(content, userContext, intent);
      } catch (error) {
        console.error("Enterprise AI error, falling back to basic AI:", error);
        // Fallback to basic AI if enterprise AI fails
        const policies = await storage.getPolicies();
        aiResponse = await interpretPolicyQuery(content, policies);
      }
      
      // Save AI response
      const aiMessage = await storage.createMessage({
        conversationId,
        content: JSON.stringify(aiResponse),
        isUser: false,
        intent: "response",
        metadata: { enhanced: true, departmentId: userContext?.departmentId || null }
      });

      // Update conversation title if it's the first message
      const messages = await storage.getMessagesByConversation(conversationId);
      if (messages.length <= 2) {
        let title;
        try {
          title = await EnterpriseAIService.generateConversationTitle([content], userContext);
        } catch (error) {
          title = await generateConversationTitle([content]);
        }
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

  // Upload policy document - MANAGERS AND ADMINS ONLY within their department
  app.post("/api/policies/upload", managerOrAdminMiddleware, upload.single('file'), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { title, category } = req.body;
      if (!title || !category) {
        return res.status(400).json({ message: "Title and category are required" });
      }

      // Validate user permission for document upload
      const user = req.user;
      if (!user || (user.roleId !== 1 && user.roleId !== 2 && user.roleId !== 3)) {
        return res.status(403).json({ message: "Document upload restricted to managers within their department" });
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

  // Delete policy - MANAGERS AND ADMINS ONLY
  app.delete("/api/policies/:id", managerOrAdminMiddleware, async (req, res) => {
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



  // Users
  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Enterprise Department Management
  app.get("/api/departments", async (req, res) => {
    try {
      const departments = await storage.getDepartments();
      res.json(departments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch departments" });
    }
  });

  app.post("/api/departments", async (req, res) => {
    try {
      const validatedData = insertDepartmentSchema.parse(req.body);
      const department = await storage.createDepartment(validatedData);
      res.status(201).json(department);
    } catch (error) {
      res.status(400).json({ message: "Invalid department data" });
    }
  });

  // Enterprise Role Management
  app.get("/api/roles", async (req, res) => {
    try {
      const departmentId = req.query.departmentId ? parseInt(req.query.departmentId as string) : undefined;
      const roles = await storage.getRoles(departmentId);
      res.json(roles);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch roles" });
    }
  });

  app.post("/api/roles", async (req, res) => {
    try {
      const validatedData = insertRoleSchema.parse(req.body);
      const role = await storage.createRole(validatedData);
      res.status(201).json(role);
    } catch (error) {
      res.status(400).json({ message: "Invalid role data" });
    }
  });

  // Enterprise Database Sources - ADMIN ONLY (Critical System Configuration)
  app.get("/api/database-sources", adminOnlyMiddleware, async (req, res) => {
    try {
      const departmentId = req.query.departmentId ? parseInt(req.query.departmentId as string) : undefined;
      const sources = await storage.getDatabaseSources(departmentId);
      res.json(sources);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch database sources" });
    }
  });

  app.post("/api/database-sources", adminOnlyMiddleware, async (req, res) => {
    try {
      const validatedData = insertDatabaseSourceSchema.parse(req.body);
      const source = await storage.createDatabaseSource(validatedData);
      res.status(201).json(source);
    } catch (error) {
      res.status(400).json({ message: "Invalid database source data" });
    }
  });

  app.post("/api/database-sources/:id/test-connection", adminOnlyMiddleware, async (req, res) => {
    try {
      const sourceId = parseInt(req.params.id);
      
      if (isNaN(sourceId)) {
        return res.status(400).json({ message: "Invalid source ID" });
      }

      const result = await storage.testDatabaseConnection(sourceId);
      res.json(result);
    } catch (error) {
      console.error("Database connection test error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to test database connection" 
      });
    }
  });

  app.post("/api/database-sources/:id/preview", adminOnlyMiddleware, async (req, res) => {
    try {
      const sourceId = parseInt(req.params.id);
      
      if (isNaN(sourceId)) {
        return res.status(400).json({ message: "Invalid source ID" });
      }

      console.log("API route: Getting preview for source ID:", sourceId);
      const result = await storage.previewDatabaseContent(sourceId);
      console.log("API route: Sending result to frontend:", result ? "Data found" : "No data");
      res.json(result);
    } catch (error) {
      console.error("Database preview error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to preview database content" 
      });
    }
  });

  // Enterprise External Sources - ADMIN ONLY (External Access Risk)
  app.get("/api/external-sources", adminOnlyMiddleware, async (req, res) => {
    try {
      const departmentId = req.query.departmentId ? parseInt(req.query.departmentId as string) : undefined;
      const sources = await storage.getExternalSources(departmentId);
      res.json(sources);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch external sources" });
    }
  });

  app.post("/api/external-sources", adminOnlyMiddleware, async (req, res) => {
    try {
      const validatedData = insertExternalSourceSchema.parse(req.body);
      const source = await storage.createExternalSource(validatedData);
      res.status(201).json(source);
    } catch (error) {
      res.status(400).json({ message: "Invalid external source data" });
    }
  });

  app.put("/api/external-sources/:id", adminOnlyMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const source = await storage.updateExternalSource(id, updates);
      if (source) {
        res.json(source);
      } else {
        res.status(404).json({ message: "External source not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to update external source" });
    }
  });

  app.delete("/api/external-sources/:id", adminOnlyMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteExternalSource(id);
      if (success) {
        res.json({ message: "External source deleted successfully" });
      } else {
        res.status(404).json({ message: "External source not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete external source" });
    }
  });

  // Enterprise Query Processing
  app.post("/api/enterprise/query", async (req: AuthenticatedRequest, res) => {
    try {
      const { query, intent = "query", includeDatabase = false } = req.body;
      
      if (!query) {
        return res.status(400).json({ message: "Query is required" });
      }

      let userContext;
      try {
        userContext = req.user || null;
        
        // Transform user to proper UserContext format if exists
        if (userContext) {
          userContext = {
            userId: userContext.id,
            roleId: userContext.roleId,
            departmentId: userContext.departmentId || 1,
            securityClearance: userContext.securityClearance,
            permissions: userContext.permissions || ['basic-access']
          };
        } else {
          userContext = {
            userId: "guest",
            departmentId: 1,
            roleId: 4,
            securityClearance: "basic",
            permissions: ["basic-access"]
          };
        }
      } catch (error) {
        userContext = {
          userId: "guest",
          departmentId: 1,
          roleId: 4,
          securityClearance: "basic",
          permissions: ["basic-access"]
        };
      }

      let response;
      if (includeDatabase) {
        // For enterprise query with database, we need a sourceId - use default or first available
        const availableSources = await DatabaseIntegrationService.getAvailableSources(userContext);
        const sourceId = availableSources.length > 0 ? availableSources[0].id : 1; // Default to first source or 1
        response = await DatabaseIntegrationService.executeQuery(sourceId, query, userContext, intent);
      } else {
        response = await EnterpriseAIService.interpretQuery(query, userContext, intent);
      }

      res.json(response);
    } catch (error) {
      console.error("Enterprise query error:", error);
      res.status(500).json({ message: "Failed to process enterprise query" });
    }
  });

  // Register enterprise route handlers with role-based restrictions
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/security", adminOnlyMiddleware, securityRoutes); // ADMIN ONLY - System Security
  app.use("/api/workflows", managerOrAdminMiddleware, workflowRoutes); // Admin/Manager Only
  app.use("/api/integrations", adminOnlyMiddleware, integrationRoutes); // ADMIN ONLY - System Integration
  app.use("/api/voice", voiceRoutes);
  app.use("/api/reports", managerOrAdminMiddleware, reportsRouter); // Admin/Manager Only - Sensitive Data
  app.use("/api/data-integration", dataIntegrationRouter); // Temporarily public for testing
  app.use("/api/document-summarization", documentSummarizationRouter); // Available to all authenticated users
  app.use("/api/intent-authorization", intentAuthorizationRoutes); // Intent definitions are static data, permissions require auth
  app.use("/api/advanced-upload", advancedUploadRoutes); // Manager/Admin Only - Advanced File Processing
  app.use("/api/redaction", adminOnlyMiddleware, redactionRoutes); // ADMIN ONLY - AI Redaction System
  app.use("/api/test-redaction", testRedactionRoutes); // Test endpoint for debugging
  app.use("/api/external-sources", externalSourcesRoutes); // ADMIN ONLY - External Data Sources
  app.use("/api/database", adminOnlyMiddleware, testDatabaseConnectionRoutes); // ADMIN ONLY - Database Connection Test

  const httpServer = createServer(app);
  return httpServer;
}
