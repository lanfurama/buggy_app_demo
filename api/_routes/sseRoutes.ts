// GET /events/driver — SSE endpoint for driver real-time updates
// Mounted BEFORE authMiddleware because EventSource can't send custom headers.
// Auth is handled inline via query params verified against DB.
import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { sseHub } from '../_services/sseHub.js';
import { userModel } from '../_models/userModel.js';
import { normalizeAuthRole } from '../_middleware/authMiddleware.js';
import logger from '../_utils/logger.js';

const router = Router();

// Limit SSE connection attempts: 10 per IP per minute (prevents DB query abuse)
const sseLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  message: { error: 'Too many connection attempts, try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/driver', sseLimiter, async (req: Request, res: Response) => {
  // EventSource can't set custom headers — read auth from query params
  const userIdParam = req.query['x-user-id'];
  const roleParam = req.query['x-user-role'];

  if (!userIdParam || !roleParam) {
    return res.status(401).json({ error: 'Missing authentication params' });
  }

  const userId = parseInt(String(userIdParam), 10);
  if (isNaN(userId) || userId <= 0) {
    return res.status(401).json({ error: 'Invalid user id' });
  }

  // Verify user exists in DB and role matches (same logic as authMiddleware)
  try {
    const user = await userModel.getById(userId);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    const actualRole = normalizeAuthRole(user.role);
    const claimedRole = normalizeAuthRole(String(roleParam));
    if (!actualRole || !claimedRole || actualRole !== claimedRole) {
      return res.status(403).json({ error: 'Role mismatch' });
    }
    if (actualRole !== 'DRIVER') {
      return res.status(403).json({ error: 'Forbidden: drivers only' });
    }
  } catch (err) {
    logger.error({ err }, '[SSE] Auth verification failed');
    return res.status(500).json({ error: 'Auth verification failed' });
  }

  const driverId = String(userId);

  // SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // prevent nginx buffering
  res.flushHeaders();

  // Register client
  sseHub.addClient(driverId, res);

  // Send initial connected event
  res.write(`event: connected\ndata: ${JSON.stringify({ driverId })}\n\n`);

  // Cleanup on disconnect
  req.on('close', () => {
    sseHub.removeClient(driverId, res);
  });
});

export default router;
