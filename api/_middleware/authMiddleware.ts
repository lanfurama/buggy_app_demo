/**
 * Auth Middleware — header-based (pha 1, trước khi nâng cấp lên JWT).
 *
 * Client gửi 2 header:
 *   x-user-id:   user id trong bảng users
 *   x-user-role: role tuyên bố (GUEST | ADMIN | DRIVER | STAFF | SUPERVISOR | RECEPTION)
 *
 * Middleware verify user tồn tại trong DB và role khớp với record thật.
 * Nếu khớp, attach req.user = { id, role } để các controller sau dùng.
 */

import { Request, Response, NextFunction } from 'express';
import { userModel } from '../_models/userModel.js';
import logger from '../_utils/logger.js';

export type AuthRole = 'GUEST' | 'ADMIN' | 'DRIVER' | 'STAFF' | 'SUPERVISOR' | 'RECEPTION';

const CANONICAL_ROLES: readonly AuthRole[] = [
  'GUEST',
  'ADMIN',
  'DRIVER',
  'STAFF',
  'SUPERVISOR',
  'RECEPTION',
];

/** Chuẩn hoá role từ DB/header (trim + uppercase) để tránh lệch case và khoảng trắng. */
export function normalizeAuthRole(role: unknown): AuthRole | null {
  if (role == null) return null;
  const r = String(role).trim().toUpperCase();
  return (CANONICAL_ROLES as readonly string[]).includes(r) ? (r as AuthRole) : null;
}

export interface AuthUser {
  id: number;
  role: AuthRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const userIdHeader = req.header('x-user-id');
  const roleHeader = req.header('x-user-role');

  if (!userIdHeader || !roleHeader) {
    res.status(401).json({ error: 'Missing authentication headers' });
    return;
  }

  const userId = parseInt(userIdHeader, 10);
  if (isNaN(userId) || userId <= 0) {
    res.status(401).json({ error: 'Invalid user id' });
    return;
  }

  try {
    const user = await userModel.getById(userId);
    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    const actualRole = normalizeAuthRole(user.role);
    const claimedRole = normalizeAuthRole(roleHeader);
    if (!actualRole || !claimedRole) {
      logger.warn(
        { userId, roleHeader, dbRole: user.role, path: req.path },
        '[auth] Invalid role value'
      );
      res.status(403).json({ error: 'Invalid role' });
      return;
    }
    if (actualRole !== claimedRole) {
      logger.warn(
        { userId, claimedRole: roleHeader, actualRole: user.role, path: req.path },
        '[auth] Role mismatch — possible tampering'
      );
      res.status(403).json({ error: 'Role mismatch' });
      return;
    }

    req.user = { id: user.id, role: actualRole };
    next();
  } catch (err) {
    logger.error({ err, path: req.path }, '[auth] verification failed');
    res.status(500).json({ error: 'Auth verification failed' });
  }
}
