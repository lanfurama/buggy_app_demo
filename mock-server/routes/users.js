import { Router } from 'express';
import { state } from '../state.js';

export const usersRouter = Router();

/**
 * GET /users/me
 * Returns the current user based on x-user-id header.
 */
usersRouter.get('/me', (req, res) => {
  const rawId = req.headers['x-user-id'];
  if (!rawId) return res.status(401).json({ error: 'Missing x-user-id header' });

  // IDs are stored as strings in seed (String(id))
  const u = findUserById(rawId);
  if (!u) return res.status(404).json({ error: 'User not found' });

  const { password: _, ...safe } = u;
  return res.json(safe);
});

/**
 * GET /users/room/:roomNumber
 * Find a guest user by roomNumber.
 * Returns 404 if not found (caller suppresses 404 logs — this is expected polling behaviour).
 */
usersRouter.get('/room/:roomNumber', (req, res) => {
  for (const u of state.users.values()) {
    if (u.role === 'GUEST' && String(u.roomNumber) === String(req.params.roomNumber)) {
      const { password: _, ...safe } = u;
      return res.json(safe);
    }
  }
  return res.status(404).json({ error: 'Room not found' });
});

/**
 * PATCH /users/:id
 * Partial update of a user. Used for language preference, location, etc.
 */
usersRouter.patch('/:id', (req, res) => {
  const u = findUserById(req.params.id);
  if (!u) return res.status(404).json({ error: 'User not found' });

  // Merge updates (do not allow role change via PATCH)
  const { role: _role, id: _id, password: _pw, ...updates } = req.body || {};
  Object.assign(u, updates, { updatedAt: Date.now() });

  const { password: _, ...safe } = u;
  return res.json(safe);
});

// ─── helpers ────────────────────────────────────────────────────────────────

function findUserById(rawId) {
  const strId = String(rawId);
  for (const u of state.users.values()) {
    if (String(u.id) === strId) return u;
  }
  return null;
}
