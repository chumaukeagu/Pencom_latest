import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initializeDatabase } from "./init-database";
import { initializeEnterpriseDatabase } from "./init-enterprise-tables";
import { initializeIntentPermissions } from "./init-intent-permissions";
import { initializeUserPasswords } from "./init-user-passwords";
import { initializeRBAC } from "./init-rbac";
import { initializeOnboardingTables } from "./init-onboarding";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // Check required environment variables
    const requiredEnvVars = ['DATABASE_URL'];
    const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingEnvVars.length > 0) {
      console.error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
      process.exit(1);
    }

    console.log('Environment variables validated successfully');

    // Initialize database with error handling
    try {
      console.log('Initializing database...');
      await initializeDatabase();
      console.log('✓ Basic database initialized');
    } catch (error) {
      console.error('Database initialization failed:', error instanceof Error ? error.message : String(error));
    }

    try {
      await initializeRBAC();
      console.log('✓ RBAC system initialized');
    } catch (error) {
      console.error('RBAC initialization failed:', error instanceof Error ? error.message : String(error));
    }

    try {
      await initializeUserPasswords();
      console.log('✓ User passwords initialized');
    } catch (error) {
      console.error('User passwords initialization failed:', error instanceof Error ? error.message : String(error));
    }

    try {
      await initializeIntentPermissions();
      console.log('✓ Intent permissions initialized');
    } catch (error) {
      console.error('Intent permissions initialization failed:', error instanceof Error ? error.message : String(error));
    }

    try {
      await initializeEnterpriseDatabase();
      console.log('✓ Enterprise database initialized');
    } catch (error) {
      console.error('Enterprise database initialization failed:', error instanceof Error ? error.message : String(error));
    }

    try {
      await initializeOnboardingTables();
      console.log('✓ Onboarding tables initialized');
    } catch (error) {
      console.error('Onboarding initialization failed:', error instanceof Error ? error.message : String(error));
    }

    const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error('Error:', err);
    console.error('Stack:', err.stack);

    res.status(status).json({ message, error: process.env.NODE_ENV === 'development' ? err.stack : undefined });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });

  } catch (error) {
    console.error('Failed to start server:', error);
    console.error('Stack:', error instanceof Error ? error.stack : error);
    process.exit(1);
  }
})();
