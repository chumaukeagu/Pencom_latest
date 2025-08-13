import express from 'express';
import { AuthService, requireAuth, optionalAuth, type AuthenticatedRequest } from '../services/auth';
import { storage } from '../storage';
import { z } from 'zod';

const router = express.Router();

// Validation schemas
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const validation = loginSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({
        message: 'Invalid input',
        errors: validation.error.errors
      });
    }

    const { email, password } = validation.data;
    const result = await AuthService.login(email, password, req);

    if (result.success) {
      res.json({
        message: result.message,
        user: {
          id: result.user!.id,
          email: result.user!.email,
          firstName: result.user!.firstName,
          lastName: result.user!.lastName,
          departmentId: result.user!.departmentId,
          roleId: result.user!.roleId,
          securityClearance: result.user!.securityClearance,
          mustChangePassword: result.user!.mustChangePassword,
          mfaEnabled: result.user!.mfaEnabled,
        },
        token: result.token,
        sessionToken: result.sessionToken,
      });
    } else {
      res.status(401).json({ message: result.message });
    }
  } catch (error) {
    console.error('Login endpoint error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Logout endpoint
router.post('/logout', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sessionToken = req.headers['x-session-token'] as string;
    
    if (!sessionToken) {
      return res.status(400).json({ message: 'Session token required' });
    }

    const success = await AuthService.logout(sessionToken, req.user?.id);
    
    if (success) {
      res.json({ message: 'Logout successful' });
    } else {
      res.status(500).json({ message: 'Logout failed' });
    }
  } catch (error) {
    console.error('Logout endpoint error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get current user info
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Get fresh user data with permissions
    const userWithDetails = await storage.getUserWithRoleAndDepartment(req.user.id);
    
    if (!userWithDetails) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get user permissions
    const permissions = userWithDetails.roleId 
      ? await storage.getPermissionsByRole(userWithDetails.roleId)
      : [];

    res.json({
      id: userWithDetails.id,
      email: userWithDetails.email,
      firstName: userWithDetails.firstName,
      lastName: userWithDetails.lastName,
      departmentId: userWithDetails.departmentId,
      roleId: userWithDetails.roleId,
      securityClearance: userWithDetails.securityClearance,
      isActive: userWithDetails.isActive,
      mfaEnabled: userWithDetails.mfaEnabled,
      mustChangePassword: userWithDetails.mustChangePassword,
      lastLoginAt: userWithDetails.lastLoginAt,
      role: userWithDetails.role,
      department: userWithDetails.department,
      permissions: permissions.map(p => ({
        name: p.name,
        resource: p.resource,
        action: p.action,
        category: p.category,
      })),
    });
  } catch (error) {
    console.error('Get user info error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Change password
router.post('/change-password', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validation = changePasswordSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({
        message: 'Invalid input',
        errors: validation.error.errors
      });
    }

    if (!req.user) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const { currentPassword, newPassword } = validation.data;
    
    // Get current user data
    const user = await storage.getUser(req.user.id);
    if (!user || !user.passwordHash) {
      return res.status(400).json({ message: 'Unable to change password' });
    }

    // Verify current password
    const isCurrentPasswordValid = await AuthService.verifyPassword(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      await AuthService.logAuditEvent(req.user.id, 'password_change_failed', 'user', req.user.id, {
        reason: 'invalid_current_password',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedNewPassword = await AuthService.hashPassword(newPassword);
    
    // Update user password
    await storage.upsertUser({
      ...user,
      passwordHash: hashedNewPassword,
      passwordChangedAt: new Date(),
      mustChangePassword: false,
    });

    await AuthService.logAuditEvent(req.user.id, 'password_changed', 'user', req.user.id, {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get user's active sessions
router.get('/sessions', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const sessions = await storage.getUserActiveSessions(req.user.id);
    
    res.json(sessions.map(session => ({
      id: session.id,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      createdAt: session.createdAt,
      lastAccessedAt: session.lastAccessedAt,
      expiresAt: session.expiresAt,
      isCurrent: session.sessionToken === req.headers['x-session-token']
    })));
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Revoke a session
router.delete('/sessions/:sessionToken', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const { sessionToken } = req.params;
    
    // Verify the session belongs to the user
    const session = await storage.getUserSession(sessionToken);
    if (!session || session.userId !== req.user.id) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const success = await storage.invalidateUserSession(sessionToken);
    
    if (success) {
      await AuthService.logAuditEvent(req.user.id, 'session_revoked', 'user_session', sessionToken, {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      res.json({ message: 'Session revoked successfully' });
    } else {
      res.status(500).json({ message: 'Failed to revoke session' });
    }
  } catch (error) {
    console.error('Revoke session error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Check authentication status (for optional auth scenarios)
router.get('/check', optionalAuth, async (req: AuthenticatedRequest, res) => {
  res.json({
    authenticated: !!req.user,
    user: req.user ? {
      id: req.user.id,
      email: req.user.email,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      role: req.user.role?.name,
      department: req.user.department?.name,
    } : null
  });
});

export default router;