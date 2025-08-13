import { db } from "./db";
import { users } from "@shared/schema";
import { AuthService } from "./services/auth";
import { ne, isNull } from "drizzle-orm";

export async function initializeUserPasswords() {
  try {
    console.log("Setting up user passwords...");

    // Force password reset for all users to use new password
    const allUsers = await db
      .select()
      .from(users);

    if (allUsers.length === 0) {
      console.log("No users found in database");
      return;
    }

    console.log(`Updating passwords for ${allUsers.length} users`);

    // Default password for all users (should be changed in production)
    const defaultPassword = "@Sn123456.";
    const hashedPassword = await AuthService.hashPassword(defaultPassword);

    // Update all users with new password
    for (const user of allUsers) {
      try {
        await db
          .update(users)
          .set({
            passwordHash: hashedPassword,
            passwordChangedAt: new Date()
          })
          .where(ne(users.id, user.id));
      } catch (error) {
        console.warn(`Failed to set password for user ${user.email}:`, error);
      }
    }

    console.log("✓ Default passwords set for all users");
    console.log("✓ Default password: '@Sn123456.' (change in production)");
    
    // Display user credentials
    console.log("\n=== USER CREDENTIALS ===");
    console.log("Email addresses with updated password '@Sn123456.':");
    for (const user of allUsers) {
      console.log(`- ${user.email} (${user.firstName} ${user.lastName})`);
    }
    console.log("========================\n");

  } catch (error) {
    console.error("Error initializing user passwords:", error);
  }
}