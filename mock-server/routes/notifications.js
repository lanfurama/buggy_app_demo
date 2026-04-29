import { Router } from 'express';
import { state } from '../state.js';

export const notificationsRouter = Router();

// GET /notifications  — list notifications for current user
notificationsRouter.get('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  const numId = Number(userId);
  const notes = state.notifications.get(userId)
    || state.notifications.get(numId)
    || [];
  res.json(notes);
});

// PATCH or PUT /:id/read  — mark notification as read
notificationsRouter.patch('/:id/read', (_req, res) => res.json({ ok: true }));
notificationsRouter.put('/:id/read', (_req, res) => res.json({ ok: true }));

// Push subscription endpoints — accept but don't actually subscribe
notificationsRouter.post('/subscribe', (_req, res) => res.json({ ok: true, mock: true }));
notificationsRouter.post('/push-subscription', (_req, res) => res.json({ ok: true, mock: true }));
notificationsRouter.delete('/subscribe', (_req, res) => res.json({ ok: true }));
notificationsRouter.delete('/push-subscription', (_req, res) => res.json({ ok: true }));

// VAPID public key — return mock key so frontend doesn't crash
notificationsRouter.get('/vapid-public-key', (_req, res) =>
  res.json({ key: 'mock-vapid-key-for-demo-only' }),
);
