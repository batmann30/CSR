import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthTokenPayload, UserRole, AdminSubRole } from './types';
import { store } from './store';

const JWT_SECRET = process.env.JWT_SECRET || 'csr-connect-secret-key-india-2025';

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

export function generateToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): AuthTokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthTokenPayload;
  } catch (error) {
    return null;
  }
}

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, error: 'Authentication token required' });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(403).json({ success: false, error: 'Invalid or expired authentication token' });
  }

  const user = store.users.find(u => u.id === payload.userId && u.isActive);
  if (!user) {
    return res.status(403).json({ success: false, error: 'User account no longer active or found' });
  }

  req.user = {
    ...payload,
    adminSubRole: user.adminSubRole || payload.adminSubRole
  };
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        error: `Access forbidden: Requires role ${allowedRoles.join(' or ')} (current role: ${req.user.role})` 
      });
    }

    next();
  };
}

export function requireAdminSubRole(...allowedSubRoles: AdminSubRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Admin access required' });
    }

    const currentSubRole: AdminSubRole = req.user.adminSubRole || 'head_admin';
    // Head Admin has apex authority across all tasks; otherwise must match allowed sub roles
    if (currentSubRole === 'head_admin' || allowedSubRoles.includes(currentSubRole)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      error: `Access restricted: Requires ${allowedSubRoles.join(' or ')} privilege. Your current role is ${currentSubRole}.`
    });
  };
}

export function optionalToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.user = payload;
    }
  }
  next();
}
