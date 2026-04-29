import { Router } from 'express';
import { state } from '../state.js';

export const authRouter = Router();

/**
 * POST /auth/guest
 * Guest login by lastName + roomNumber (legacy method)
 * Body: { lastName: string, roomNumber: string }
 * Response: { success: boolean, user?: User, message?: string }
 */
authRouter.post('/guest', (req, res) => {
  const { lastName, roomNumber } = req.body || {};

  if (!lastName || !roomNumber) {
    return res.status(400).json({ success: false, message: 'lastName and roomNumber are required' });
  }

  for (const u of state.users.values()) {
    if (
      u.role === 'GUEST' &&
      String(u.roomNumber) === String(roomNumber).trim() &&
      u.lastName?.toLowerCase() === String(lastName).trim().toLowerCase()
    ) {
      const { password: _, ...safe } = u;
      return res.json({ success: true, user: safe });
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Invalid credentials. Try room 101 / Smith or room 205 / Nguyen.',
  });
});

/**
 * POST /auth/guest/code
 * Guest login by check-in code (new secure method)
 * Body: { checkInCode: string }
 * Response: { success: boolean, user?: User, message?: string }
 */
authRouter.post('/guest/code', (req, res) => {
  const { checkInCode } = req.body || {};

  if (!checkInCode) {
    return res.status(400).json({ success: false, message: 'checkInCode is required' });
  }

  for (const u of state.users.values()) {
    if (
      u.role === 'GUEST' &&
      u.checkInCode &&
      u.checkInCode.toUpperCase() === String(checkInCode).trim().toUpperCase()
    ) {
      const { password: _, ...safe } = u;
      return res.json({ success: true, user: safe });
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Invalid check-in code. Try SMITH101 or NGUYEN205.',
  });
});

/**
 * POST /auth/staff
 * Staff / Driver / Admin / Supervisor login by username (roomNumber field) + password
 * Body: { username: string, password: string }
 * Response: { success: boolean, user: User }
 */
authRouter.post('/staff', (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'username and password are required' });
  }

  for (const u of state.users.values()) {
    // Staff users have a role other than GUEST and use roomNumber as username
    if (
      u.role !== 'GUEST' &&
      String(u.roomNumber).toLowerCase() === String(username).trim().toLowerCase() &&
      u.password === String(password)
    ) {
      const { password: _, ...safe } = u;
      return res.json({ success: true, user: safe });
    }
  }

  return res.status(401).json({ success: false, message: 'Invalid staff credentials' });
});

/**
 * POST /auth/superadmin/verify
 * Superadmin credential check (simplified: accept hardcoded demo creds)
 * Body: { username: string, password: string }
 * Response: { success: boolean, error?: string }
 */
authRouter.post('/superadmin/verify', (req, res) => {
  const { username, password } = req.body || {};
  // Demo only: hardcoded superadmin credentials
  if (username === 'superadmin' && password === 'super123') {
    return res.json({ success: true });
  }
  return res.status(401).json({ success: false, error: 'Invalid superadmin credentials' });
});
