import { db } from "./db";
import { storage } from "./storage";

export async function initializeOnboardingTables() {
  try {
    console.log("Initializing onboarding system...");

    // Test tables accessibility
    const users = await db.query.users.findMany({ limit: 1 });
    console.log("✓ User table accessible");

    // Check if any user has onboarding progress
    const existingProgress = await storage.getUserCompletedOnboardingSteps("admin");
    
    if (existingProgress.length === 0) {
      // Initialize default preferences for admin user
      try {
        await storage.createUserPreferences({
          userId: "admin",
          theme: "light",
          language: "en",
          timezone: "Africa/Lagos",
          notifications: {
            email: true,
            browser: true,
            sms: false,
            onboarding: true
          },
          onboardingPreferences: {
            showHints: true,
            autoProgress: false,
            skipOptionalSteps: false,
            preferredPace: "normal"
          },
          workPreferences: {
            defaultDashboard: "overview",
            showWelcomeMessage: true,
            compactMode: false
          },
          privacySettings: {
            shareAnalytics: true,
            allowPersonalization: true,
            trackUsagePatterns: true
          }
        });
        console.log("✓ Default preferences created for admin user");
      } catch (error) {
        console.log("ℹ Admin preferences may already exist");
      }

      // Initialize preferences for a few other users
      const sampleUsers = [
        "finance.manager@pencom.gov.ng",
        "hr.manager@pencom.gov.ng",
        "it.support@pencom.gov.ng"
      ];

      for (const userId of sampleUsers) {
        try {
          await storage.createUserPreferences({
            userId,
            theme: "light",
            language: "en",
            timezone: "Africa/Lagos",
            notifications: {
              email: true,
              browser: true,
              sms: false,
              onboarding: true
            },
            onboardingPreferences: {
              showHints: true,
              autoProgress: false,
              skipOptionalSteps: false,
              preferredPace: "normal"
            },
            workPreferences: {
              defaultDashboard: "overview",
              showWelcomeMessage: true,
              compactMode: false
            },
            privacySettings: {
              shareAnalytics: true,
              allowPersonalization: true,
              trackUsagePatterns: true
            }
          });
        } catch (error) {
          // User preferences might already exist
        }
      }
      
      console.log("✓ Sample user preferences initialized");
    }

    console.log("Onboarding system initialized successfully");
    return true;
  } catch (error) {
    console.error("Failed to initialize onboarding system:", error);
    return false;
  }
}