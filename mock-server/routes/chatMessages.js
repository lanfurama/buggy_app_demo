import { Router } from 'express';
import { state, nextId } from '../state.js';

export const chatMessagesRouter = Router();

// Helper: get message store key from query/body
const roomKey = (room) => `room:${room}`;

// GET /chat-messages/room/:room  — optionally ?service_type=xxx
chatMessagesRouter.get('/room/:room', (req, res) => {
  const key = roomKey(req.params.room);
  const all = state.chatMessages.get(key) || [];
  const { service_type } = req.query;
  if (service_type) {
    return res.json(all.filter((m) => m.service_type === service_type));
  }
  res.json(all);
});

// POST /chat-messages/room/:room/mark-read  — always ok
chatMessagesRouter.post('/room/:room/mark-read', (_req, res) => {
  res.json({ ok: true });
});

// GET /chat-messages/room/:room/unread  — return 0
chatMessagesRouter.get('/room/:room/unread', (_req, res) => {
  res.json({ unreadCount: 0 });
});

// DELETE /chat-messages/room/:room  — clear room chat
chatMessagesRouter.delete('/room/:room', (req, res) => {
  state.chatMessages.delete(roomKey(req.params.room));
  res.json({ ok: true });
});

// GET /chat-messages/unread/batch  — return empty counts
chatMessagesRouter.get('/unread/batch', (_req, res) => {
  res.json({ counts: {} });
});

// GET /chat-messages?rideId=:id  OR  ?serviceRequestId=:id
chatMessagesRouter.get('/', (req, res) => {
  const key = req.query.rideId
    ? `ride:${req.query.rideId}`
    : req.query.serviceRequestId
    ? `service:${req.query.serviceRequestId}`
    : null;
  if (!key) return res.json([]);
  res.json(state.chatMessages.get(key) || []);
});

// POST /chat-messages  — create a message
chatMessagesRouter.post('/', (req, res) => {
  const { rideId, serviceRequestId, room_number, role, text, sender, message, senderRole, service_type, user_id, translated_text, target_language, response_blocks } = req.body || {};

  // Determine storage key: ride, service request, or room-based
  let key;
  if (rideId) {
    key = `ride:${rideId}`;
  } else if (serviceRequestId) {
    key = `service:${serviceRequestId}`;
  } else if (room_number) {
    key = roomKey(room_number);
  } else {
    return res.status(400).json({ error: 'rideId, serviceRequestId, or room_number required' });
  }

  const msg = {
    id: nextId(),
    rideId: rideId || null,
    serviceRequestId: serviceRequestId || null,
    room_number: room_number || null,
    role: role || null,
    text: text || message || '',
    sender: sender || null,
    senderRole: senderRole || null,
    service_type: service_type || null,
    user_id: user_id || null,
    translated_text: translated_text || null,
    target_language: target_language || null,
    response_blocks: response_blocks || null,
    created_at: new Date().toISOString(),
  };

  const arr = state.chatMessages.get(key) || [];
  arr.push(msg);
  state.chatMessages.set(key, arr);

  res.status(201).json(msg);
});
