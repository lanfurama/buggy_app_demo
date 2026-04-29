/**
 * Role-based authorization guard. Dùng SAU authMiddleware.
 *
 * Ví dụ:
 *   router.use(requireRole('DRIVER'));
 *   router.post('/assign-vehicle', requireRole(['ADMIN', 'SUPERVISOR']), handler);
 */

import { Request, Response, NextFunction } from 'express';
import { AuthRole, normalizeAuthRole } from './authMiddleware.js';

export function requireRole(roles: AuthRole | AuthRole[]) {
  const allowed = Array.isArray(roles) ? roles : [roles];
  const allowedSet = new Set(allowed.map((r) => String(r).trim().toUpperCase()));
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthenticated' });
      return;
    }
    const role = normalizeAuthRole(req.user.role);
    if (!role || !allowedSet.has(role)) {
      res.status(403).json({ error: 'Forbidden: insufficient role' });
      return;
    }
    next();
  };
}

/** Cho phép mọi role đã authenticate, chỉ chặn GUEST. */
export const requireStaff = requireRole(['ADMIN', 'DRIVER', 'STAFF', 'SUPERVISOR', 'RECEPTION']);
