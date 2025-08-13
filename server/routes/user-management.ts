import express from "express";
import { storage } from "../storage";
import { requireAuth, requirePermission } from "../services/auth";
import { insertUserSchema, User } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcryptjs";

const router = express.Router();

// Schema for user creation/update
const createUserSchema = insertUserSchema.extend({
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  roleIds: z.array(z.number()).optional()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const updateUserSchema = insertUserSchema.extend({
  password: z.string().min(8).optional(),
  confirmPassword: z.string().optional(),
  roleIds: z.array(z.number()).optional()
}).refine((data) => {
  if (data.password && data.confirmPassword) {
    return data.password === data.confirmPassword;
  }
  return true;
}, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Get all users with their roles and departments
router.get('/users', requireAuth, requirePermission('users', 'read'), async (req, res) => {
  try {
    const users = await storage.getUsersWithRolesAndDepartments();
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get a specific user by ID
router.get('/users/:id', requireAuth, requirePermission('users', 'read'), async (req, res) => {
  try {
    const { id } = req.params;
    const user = await storage.getUserWithRoleAndDepartment(id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Create a new user
router.post('/users', requireAuth, requirePermission('users', 'create'), async (req, res) => {
  try {
    const validatedData = createUserSchema.parse(req.body);
    const { password, confirmPassword, roleIds, ...userData } = validatedData;
    
    // Check if user with email already exists
    const existingUser = await storage.getUserByEmail(userData.email);
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Create user
    const newUser = await storage.createUser({
      ...userData,
      passwordHash: hashedPassword,
      isActive: true,
      isLocked: false,
      mustChangePassword: true,
      mfaEnabled: false
    });
    
    // Assign roles if provided
    if (roleIds && roleIds.length > 0) {
      for (const roleId of roleIds) {
        await storage.assignRoleToUser({
          userId: newUser.id,
          roleId: roleId
        });
      }
    }
    
    // Get the complete user data with roles
    const completeUser = await storage.getUserWithRoleAndDepartment(newUser.id);
    
    res.status(201).json(completeUser);
  } catch (error) {
    console.error('Error creating user:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update a user
router.put('/users/:id', requireAuth, requirePermission('users', 'update'), async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = updateUserSchema.parse(req.body);
    const { password, confirmPassword, roleIds, ...userData } = validatedData;
    
    // Check if user exists
    const existingUser = await storage.getUserWithRoleAndDepartment(id);
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Prepare update data
    const updateData: any = { ...userData };
    
    // Hash password if provided
    if (password) {
      updateData.passwordHash = await bcrypt.hash(password, 12);
      updateData.mustChangePassword = false;
    }
    
    // Update user
    const updatedUser = await storage.updateUser(id, updateData);
    
    // Update roles if provided
    if (roleIds !== undefined) {
      // Remove existing roles
      await storage.removeAllRolesFromUser(id);
      
      // Assign new roles
      if (roleIds.length > 0) {
        for (const roleId of roleIds) {
          await storage.assignRoleToUser({
            userId: id,
            roleId: roleId
          });
        }
      }
    }
    
    // Get the complete updated user data
    const completeUser = await storage.getUserWithRoleAndDepartment(id);
    
    res.json(completeUser);
  } catch (error) {
    console.error('Error updating user:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Delete a user
router.delete('/users/:id', requireAuth, requirePermission('users', 'delete'), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if user exists
    const existingUser = await storage.getUserWithRoleAndDepartment(id);
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Prevent deletion of the last admin user
    const adminUsers = await storage.getUsersByRole('Administrator');
    if (existingUser.role?.name === 'Administrator' && adminUsers.length <= 1) {
      return res.status(400).json({ error: 'Cannot delete the last administrator user' });
    }
    
    // Soft delete (deactivate) instead of hard delete for audit purposes
    await storage.updateUser(id, { 
      isActive: false,
      email: `${existingUser.email}.deleted.${Date.now()}` // Prevent email conflicts
    });
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Toggle user active status
router.patch('/users/:id/toggle-status', requireAuth, requirePermission('users', 'update'), async (req, res) => {
  try {
    const { id } = req.params;
    
    const existingUser = await storage.getUserWithRoleAndDepartment(id);
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const updatedUser = await storage.updateUser(id, { 
      isActive: !existingUser.isActive 
    });
    
    const completeUser = await storage.getUserWithRoleAndDepartment(id);
    res.json(completeUser);
  } catch (error) {
    console.error('Error toggling user status:', error);
    res.status(500).json({ error: 'Failed to toggle user status' });
  }
});

// Reset user password
router.patch('/users/:id/reset-password', requireAuth, requirePermission('users', 'update'), async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;
    
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }
    
    const existingUser = await storage.getUserWithRoleAndDepartment(id);
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    
    await storage.updateUser(id, { 
      passwordHash: hashedPassword,
      mustChangePassword: true
    });
    
    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Get available roles for assignment
router.get('/roles', requireAuth, requirePermission('roles', 'read'), async (req, res) => {
  try {
    const roles = await storage.getRoles();
    res.json(roles);
  } catch (error) {
    console.error('Error fetching roles:', error);
    res.status(500).json({ error: 'Failed to fetch roles' });
  }
});

// Get available departments
router.get('/departments', requireAuth, async (req, res) => {
  try {
    const departments = await storage.getDepartments();
    res.json(departments);
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ error: 'Failed to fetch departments' });
  }
});

export default router;