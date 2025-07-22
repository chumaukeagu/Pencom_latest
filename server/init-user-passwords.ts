import { db } from "./db";
import { users } from "@shared/schema";
import { hashPassword } from "./services/auth";
import { ne, isNull } from "drizzle-orm";

export async function initializeUserPasswords() {
  try {
    console.log("Setting up user passwords...");

    // Check if any users already have passwords
    const usersWithoutPasswords = await db
      .select()
      .from(users)
      .where(isNull(users.passwordHash));

    if (usersWithoutPasswords.length === 0) {
      console.log("All users already have passwords set");
      return;
    }

    console.log(`Setting passwords for ${usersWithoutPasswords.length} users`);

    // Default password for all users (should be changed in production)
    const defaultPassword = "pencom123";
    const hashedPassword = await hashPassword(defaultPassword);

    // Update all users without passwords
    for (const user of usersWithoutPasswords) {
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
    console.log("✓ Default password: 'pencom123' (change in production)");
    
    // Display user credentials
    console.log("\n=== USER CREDENTIALS ===");
    console.log("Email addresses with default password 'pencom123':");
    for (const user of usersWithoutPasswords) {
      console.log(`- ${user.email} (${user.firstName} ${user.lastName})`);
    }
    console.log("========================\n");

  } catch (error) {
    console.error("Error initializing user passwords:", error);
  }
}