import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db';
import { users } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { Request, Response, NextFunction } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'your-jwt-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  departmentId: number;
  roleId: number;
  securityClearance: string;
}

export interface UserContext {
  userId: string;
  roleId: number;
  departmentId: number;
  securityClearance: string;
  permissions: string[];
}

// Hash password
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

// Verify password
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Generate JWT token
export function generateToken(user: AuthUser): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      roleId: user.roleId,
      departmentId: user.departmentId,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// Verify JWT token
export function verifyToken(token: string): any {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// Login user
export async function loginUser(email: string, password: string): Promise<{ user: AuthUser; token: string } | null> {
  try {
    // Find user by email
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user || !user.passwordHash) {
      return null;
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      return null;
    }

    // Update last login
    await db
      .update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.id, user.id));

    const authUser: AuthUser = {
      id: user.id,
      email: user.email!,
      firstName: user.firstName!,
      lastName: user.lastName!,
      departmentId: user.departmentId!,
      roleId: user.roleId!,
      securityClearance: user.securityClearance!,
    };

    const token = generateToken(authUser);

    return { user: authUser, token };
  } catch (error) {
    console.error('Login error:', error);
    return null;
  }
}

// Register user (for admin use)
export async function registerUser(userData: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  departmentId: number;
  roleId: number;
  securityClearance?: string;
}): Promise<AuthUser | null> {
  try {
    // Check if user already exists
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.email, userData.email))
      .limit(1);

    if (existingUser.length > 0) {
      throw new Error('User already exists');
    }

    // Hash password
    const passwordHash = await hashPassword(userData.password);

    // Generate user ID
    const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Create user
    const [newUser] = await db
      .insert(users)
      .values({
        id: userId,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        departmentId: userData.departmentId,
        roleId: userData.roleId,
        securityClearance: userData.securityClearance || 'basic',
        passwordHash,
        isActive: true,
        passwordChangedAt: new Date(),
      })
      .returning();

    return {
      id: newUser.id,
      email: newUser.email!,
      firstName: newUser.firstName!,
      lastName: newUser.lastName!,
      departmentId: newUser.departmentId!,
      roleId: newUser.roleId!,
      securityClearance: newUser.securityClearance!,
    };
  } catch (error) {
    console.error('Registration error:', error);
    return null;
  }
}

// Get user by ID
export async function getUserById(userId: string): Promise<AuthUser | null> {
  try {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return null;
    }

    return {
      id: user.id,
      email: user.email!,
      firstName: user.firstName!,
      lastName: user.lastName!,
      departmentId: user.departmentId!,
      roleId: user.roleId!,
      securityClearance: user.securityClearance!,
    };
  } catch (error) {
    console.error('Get user error:', error);
    return null;
  }
}

// Get user context for authorization
export async function getUserContext(userId: string): Promise<UserContext> {
  const user = await getUserById(userId);
  
  if (!user) {
    // Return guest context
    return {
      userId: 'guest',
      roleId: 4, // Employee role
      departmentId: 1,
      securityClearance: 'basic',
      permissions: ['basic-access']
    };
  }

  // Basic permissions based on role and security clearance
  const permissions: string[] = ['basic-access'];
  
  // Add permissions based on role
  if (user.roleId === 1) permissions.push('admin-access', 'system-admin');
  if (user.roleId <= 3) permissions.push('manager-access');
  if (user.securityClearance !== 'basic') permissions.push('sensitive-data');

  return {
    userId: user.id,
    roleId: user.roleId,
    departmentId: user.departmentId,
    securityClearance: user.securityClearance,
    permissions
  };
}

// Authentication middleware
export function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.sendStatus(401);
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.sendStatus(403);
  }

  (req as any).user = decoded;
  next();
}

// Optional authentication middleware (doesn't block if no token)
export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      (req as any).user = decoded;
    }
  }

  next();
}