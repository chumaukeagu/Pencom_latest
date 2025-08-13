import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { storage } from '../storage';
import type { User, UserSession } from '@shared/schema';

// JWT Secret (in production, use proper secret management)
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export interface AuthenticatedRequest extends Request {
  user?: User & {
    role?: any;
    department?: any;
    permissions?: string[];
  };
  session?: UserSession;
}

export class AuthService {
  // Password utilities
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }

  static async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return await bcrypt.compare(password, hashedPassword);
  }

  // JWT utilities
  static generateJWT(payload: any): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
  }

  static verifyJWT(token: string): any {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      return null;
    }
  }

  // Session utilities
  static generateSessionToken(): string {
    return crypto.randomBytes(64).toString('hex');
  }

  // Authentication methods
  static async login(email: string, password: string, req: Request): Promise<{
    success: boolean;
    user?: User;
    token?: string;
    sessionToken?: string;
    message?: string;
  }> {
    try {
      // Find user by email
      const user = await storage.getUserByEmail(email);
      
      if (!user) {
        await AuthService.logAuditEvent(null, 'login_failed', 'authentication', null, {
          email,
          reason: 'user_not_found',
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });
        return { success: false, message: 'Invalid email or password' };
      }

      // Check if user is active
      if (!user.isActive) {
        await AuthService.logAuditEvent(user.id, 'login_failed', 'authentication', null, {
          email,
          reason: 'account_inactive',
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });
        return { success: false, message: 'Account is inactive' };
      }

      // Check if user is locked
      if (user.isLocked && user.lockedUntil && new Date() < user.lockedUntil) {
        await AuthService.logAuditEvent(user.id, 'login_failed', 'authentication', null, {
          email,
          reason: 'account_locked',
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });
        return { success: false, message: 'Account is temporarily locked due to failed login attempts' };
      }

      // Verify password
      if (!user.passwordHash || !await AuthService.verifyPassword(password, user.passwordHash)) {
        // Increment failed login attempts
        const failedAttempts = (user.failedLoginAttempts || 0) + 1;
        const shouldLock = failedAttempts >= 5;
        
        await storage.upsertUser({
          ...user,
          failedLoginAttempts: failedAttempts,
          isLocked: shouldLock,
          lockedUntil: shouldLock ? new Date(Date.now() + 30 * 60 * 1000) : undefined, // Lock for 30 minutes
        });

        await AuthService.logAuditEvent(user.id, 'login_failed', 'authentication', null, {
          email,
          reason: 'invalid_password',
          failedAttempts,
          accountLocked: shouldLock,
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });

        return { 
          success: false, 
          message: shouldLock 
            ? 'Account locked due to too many failed attempts. Try again in 30 minutes.'
            : 'Invalid email or password'
        };
      }

      // Clear failed login attempts and unlock if needed
      if (user.failedLoginAttempts && user.failedLoginAttempts > 0) {
        await storage.upsertUser({
          ...user,
          failedLoginAttempts: 0,
          isLocked: false,
          lockedUntil: null,
          lastLoginAt: new Date(),
        });
      } else {
        await storage.upsertUser({
          ...user,
          lastLoginAt: new Date(),
        });
      }

      // Generate session token
      const sessionToken = AuthService.generateSessionToken();
      
      // Create user session
      await storage.createUserSession({
        userId: user.id,
        sessionToken,
        ipAddress: req.ip || '',
        userAgent: req.get('User-Agent') || '',
        isActive: true,
        expiresAt: new Date(Date.now() + SESSION_DURATION),
      });

      // Generate JWT token
      const jwtToken = AuthService.generateJWT({
        userId: user.id,
        email: user.email,
        sessionToken
      });

      await AuthService.logAuditEvent(user.id, 'login_success', 'authentication', null, {
        email,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      return {
        success: true,
        user,
        token: jwtToken,
        sessionToken,
        message: 'Login successful'
      };

    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'Authentication service error' };
    }
  }

  static async logout(sessionToken: string, userId?: string): Promise<boolean> {
    try {
      await storage.invalidateUserSession(sessionToken);
      
      if (userId) {
        await AuthService.logAuditEvent(userId, 'logout', 'authentication', null, {});
      }
      
      return true;
    } catch (error) {
      console.error('Logout error:', error);
      return false;
    }
  }

  // Authorization methods
  static async hasPermission(userId: string, resource: string, action: string): Promise<boolean> {
    try {
      return await storage.checkUserPermission(userId, resource, action);
    } catch (error) {
      console.error('Permission check error:', error);
      return false;
    }
  }

  // Audit logging
  static async logAuditEvent(
    userId: string | null,
    action: string,
    resource: string,
    resourceId: string | null,
    details: any
  ): Promise<void> {
    try {
      await storage.createAuditLog({
        userId,
        action,
        resource,
        resourceId,
        oldValues: details.oldValues || null,
        newValues: details.newValues || null,
        ipAddress: details.ipAddress || null,
        userAgent: details.userAgent || null,
        success: details.success !== false,
        errorMessage: details.errorMessage || null,
      });
    } catch (error) {
      console.error('Audit logging error:', error);
    }
  }
}

// Authentication middleware
export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const sessionToken = req.headers['x-session-token'] as string;
    
    if (!authHeader || !sessionToken) {
      return res.status(401).json({ message: 'No authentication credentials provided' });
    }

    const token = authHeader.replace('Bearer ', '');
    const decoded = AuthService.verifyJWT(token);
    
    if (!decoded || !decoded.userId || decoded.sessionToken !== sessionToken) {
      return res.status(401).json({ message: 'Invalid authentication credentials' });
    }

    // Verify session is still active
    const session = await storage.getUserSession(sessionToken);
    if (!session) {
      return res.status(401).json({ message: 'Session expired or invalid' });
    }

    // Update session last accessed time
    await storage.updateUserSession(sessionToken, { lastAccessedAt: new Date() });

    // Get user with role and department information
    const user = await storage.getUserWithRoleAndDepartment(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Attach user and session to request
    req.user = user;
    req.session = session;
    
    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);
    res.status(500).json({ message: 'Authentication service error' });
  }
};

// Optional authentication middleware (for endpoints that work with or without auth)
export const optionalAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const sessionToken = req.headers['x-session-token'] as string;
    
    if (authHeader && sessionToken) {
      const token = authHeader.replace('Bearer ', '');
      const decoded = AuthService.verifyJWT(token);
      
      if (decoded && decoded.userId && decoded.sessionToken === sessionToken) {
        const session = await storage.getUserSession(sessionToken);
        if (session) {
          const user = await storage.getUserWithRoleAndDepartment(decoded.userId);
          if (user) {
            req.user = user;
            req.session = session;
            await storage.updateUserSession(sessionToken, { lastAccessedAt: new Date() });
          }
        }
      }
    }
    
    next();
  } catch (error) {
    console.error('Optional auth middleware error:', error);
    next(); // Continue without authentication
  }
};

// Permission-based middleware
export const requirePermission = (resource: string, action: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const hasPermission = await AuthService.hasPermission(req.user.id, resource, action);
    if (!hasPermission) {
      await AuthService.logAuditEvent(req.user.id, `unauthorized_access_${action}`, resource, null, {
        requestedAction: action,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        success: false
      });
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    next();
  };
};

// Role-based middleware
export const requireRole = (...roles: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const userRole = req.user.role.name;
    if (!roles.includes(userRole)) {
      await AuthService.logAuditEvent(req.user.id, 'unauthorized_role_access', 'role_check', null, {
        requiredRoles: roles,
        userRole,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        success: false
      });
      return res.status(403).json({ message: 'Insufficient role permissions' });
    }

    next();
  };
};

// Admin-only middleware
export const requireAdmin = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user || !req.user.role) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const isAdmin = req.user.role.name === 'Administrator' || req.user.role.canManageUsers;
  if (!isAdmin) {
    await AuthService.logAuditEvent(req.user.id, 'unauthorized_admin_access', 'admin_check', null, {
      userRole: req.user.role.name,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      success: false
    });
    return res.status(403).json({ message: 'Administrator access required' });
  }

  next();
};