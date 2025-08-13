import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    roleId: number;
    securityClearance: string;
    email?: string;
    departmentId?: number;
    permissions?: string[];
  };
  userContext?: any;
}

export const adminOnlyMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        error: 'Access denied', 
        message: 'Authentication token required' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-jwt-secret-key-change-in-production') as any;
    req.user = decoded;

    // Check if user is administrator (roleId === 1)
    if (req.user?.roleId !== 1) {
      return res.status(403).json({ 
        error: 'Access denied', 
        message: 'Administrator privileges required for this operation',
        requiredRole: 'Administrator',
        userRole: req.user ? getRoleName(req.user.roleId) : 'Unknown'
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({ 
      error: 'Access denied', 
      message: 'Invalid authentication token' 
    });
  }
};

export const managerOrAdminMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        error: 'Access denied', 
        message: 'Authentication token required' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-jwt-secret-key-change-in-production') as any;
    req.user = decoded;

    // Check if user is administrator (1) or manager (2, 3)
    const isAdmin = req.user?.roleId === 1;
    const isManager = req.user?.roleId === 2 || req.user?.roleId === 3;
    
    if (!isAdmin && !isManager) {
      return res.status(403).json({ 
        error: 'Access denied', 
        message: 'Administrator or Manager privileges required for this operation',
        requiredRole: 'Administrator or Manager',
        userRole: req.user ? getRoleName(req.user.roleId) : 'Unknown'
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({ 
      error: 'Access denied', 
      message: 'Invalid authentication token' 
    });
  }
};

function getRoleName(roleId: number): string {
  const roles: Record<number, string> = {
    1: "Administrator",
    2: "HR Manager", 
    3: "Finance Manager",
    4: "Employee",
    5: "IT Support"
  };
  return roles[roleId] || "Employee";
}