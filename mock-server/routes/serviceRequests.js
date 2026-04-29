import { Router } from 'express';
import { state, nextId } from '../state.js';

export const serviceRequestsRouter = Router();

// POST /service-requests — create new service request
serviceRequestsRouter.post('/', (req, res) => {
  const id = nextId();
  const sr = {
    id: String(id),
    type: req.body.type ?? 'DINING',
    status: req.body.status ?? 'PENDING',
    details: req.body.details ?? '',
    room_number: req.body.room_number ?? req.body.roomNumber ?? '',
    timestamp: req.body.timestamp ?? Date.now(),
    created_at: new Date().toISOString(),
    qr_location_id: req.body.qr_location_id ?? null,
    qr_location_name: req.body.qr_location_name ?? null,
    qr_location_area: req.body.qr_location_area ?? null,
  };
  state.serviceRequests.set(String(id), sr);
  res.status(201).json(sr);
});

// GET /service-requests — list all (staff/admin view) or filter by room_number + status
serviceRequestsRouter.get('/', (req, res) => {
  const { room_number, status } = req.query;
  let list = [...state.serviceRequests.values()];

  if (room_number) {
    list = list.filter(sr => String(sr.room_number) === String(room_number));
  }

  // status=active means PENDING/CONFIRMED/IN_PROGRESS (non-completed)
  if (status === 'active') {
    const activeStatuses = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'ACCEPTED'];
    list = list.filter(sr => activeStatuses.includes(sr.status));
  }

  res.json(list);
});

// GET /service-requests/active/room/:roomNumber — convenience route
serviceRequestsRouter.get('/active/room/:roomNumber', (req, res) => {
  const activeStatuses = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'ACCEPTED'];
  const list = [...state.serviceRequests.values()].filter(
    sr => String(sr.room_number) === String(req.params.roomNumber) &&
          activeStatuses.includes(sr.status)
  );
  res.json(list);
});

// GET /service-requests/:id
serviceRequestsRouter.get('/:id', (req, res) => {
  const sr = state.serviceRequests.get(req.params.id);
  if (!sr) return res.status(404).json({ error: 'Not found' });
  res.json(sr);
});

// PUT /service-requests/:id — used by frontend for status updates + rating
serviceRequestsRouter.put('/:id', (req, res) => {
  const sr = state.serviceRequests.get(req.params.id);
  if (!sr) return res.status(404).json({ error: 'Not found' });
  Object.assign(sr, req.body);
  res.json(sr);
});

// PATCH /service-requests/:id — alternative verb
serviceRequestsRouter.patch('/:id', (req, res) => {
  const sr = state.serviceRequests.get(req.params.id);
  if (!sr) return res.status(404).json({ error: 'Not found' });
  Object.assign(sr, req.body);
  res.json(sr);
});

// DELETE /service-requests/:id — cancel
serviceRequestsRouter.delete('/:id', (req, res) => {
  const existed = state.serviceRequests.has(req.params.id);
  if (!existed) return res.status(404).json({ error: 'Not found' });
  state.serviceRequests.delete(req.params.id);
  res.status(204).end();
});
