import { Router } from "express";
import { DatabaseIntegrationService } from "../services/database-integration";

const router = Router();

// Test database connectivity
router.get("/test-connection", async (req, res) => {
  try {
    console.log("Testing database connection...");
    
    // Mock user context for testing (admin user)
    const userContext = {
      userId: 1,
      roleId: 1, // Admin
      departmentId: 4, // Finance
      securityClearance: "top_secret" as const,
      email: "admin@pencom.gov.ng",
      permissions: ["database_query", "database_read", "database_write"]
    };

    // Test with a simple query
    const testQuery = "SHOW TABLES";
    
    const result = await DatabaseIntegrationService.executeQuery(
      1, // Source ID for PenCom database
      testQuery,
      userContext,
      "query"
    );

    res.json({
      success: true,
      message: "Database connection successful",
      result: result
    });

  } catch (error) {
    console.error("Database connection test failed:", error);
    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// Test with sample data query
router.get("/test-query", async (req, res) => {
  try {
    console.log("Testing sample data query...");
    
    const userContext = {
      userId: 1,
      roleId: 1,
      departmentId: 4,
      securityClearance: "top_secret" as const,
      email: "admin@pencom.gov.ng",
      permissions: ["database_query", "database_read", "database_write"]
    };

    // Query for contributor data
    const testQuery = "SELECT * FROM contributors LIMIT 5";
    
    const result = await DatabaseIntegrationService.executeQuery(
      1,
      testQuery,
      userContext,
      "query"
    );

    res.json({
      success: true,
      message: "Query executed successfully",
      result: result
    });

  } catch (error) {
    console.error("Database query test failed:", error);
    res.status(500).json({
      success: false,
      message: "Database query failed",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;