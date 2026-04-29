import { Router } from 'express';
import { state, nextId } from '../state.js';

export const rideRequestsRouter = Router();

// Active statuses (exclude COMPLETED/CANCELLED from "active" counts)
const ACTIVE_STATUSES = new Set(['SEARCHING', 'ASSIGNED', 'ARRIVING', 'ON_TRIP']);

// ─── helpers ────────────────────────────────────────────────────────────────

function findRide(rawId) {
  const strId = String(rawId);
  for (const r of state.rideRequests.values()) {
    if (String(r.id) === strId) return r;
  }
  return null;
}

/** De-duplicate rides (Map may have both string + number key for same ride). */
function allRides() {
  const seen = new Set();
  const list = [];
  for (const r of state.rideRequests.values()) {
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    list.push(r);
  }
  return list;
}

/** Pick a free driver for auto-assign. */
function pickDriver() {
  for (const d of state.drivers.values()) {
    if (d.status !== 'OFFLINE') return d;
  }
  return [...state.drivers.values()][0] || null;
}

/** Auto-progress: SEARCHING → ASSIGNED after 3 s. */
function scheduleAutoAssign(rideId) {
  setTimeout(() => {
    const ride = findRide(rideId);
    if (!ride || ride.status !== 'SEARCHING') return;
    const drv = pickDriver();
    if (!drv) return;
    ride.driverId = drv.id;
    ride.driver_id = drv.id;
    ride.driverName = drv.fullName;
    ride.status = 'ASSIGNED';
    ride.assignedAt = Date.now();
    ride.assigned_at = new Date(ride.assignedAt).toISOString();
  }, 3000);
}

// ─── routes ─────────────────────────────────────────────────────────────────

/** POST /ride-requests — create a new ride */
rideRequestsRouter.post('/', (req, res) => {
  const id = String(nextId());
  const body = req.body || {};
  const ride = {
    id,
    // Accept both snake_case (frontend sends) and camelCase
    guest_name: body.guest_name ?? body.guestName ?? 'Guest',
    room_number: body.room_number ?? body.roomNumber ?? '',
    pickup: body.pickup ?? '',
    destination: body.destination ?? '',
    status: 'SEARCHING',
    timestamp: body.timestamp ?? Date.now(),
    guest_count: body.guest_count ?? body.guestCount ?? 1,
    notes: body.notes ?? null,
    allow_split: body.allow_split ?? body.allowSplit ?? false,
    driver_id: null,
    driver_name: null,
    eta: null,
    is_merged: false,
    merged_into_id: null,
    merged_progress: 0,
    segments: null,
    // GPS coords (if provided directly in body)
    pickup_lat: body.pickupLat ?? body.pickup_lat ?? null,
    pickup_lng: body.pickupLng ?? body.pickup_lng ?? null,
    dropoff_lat: body.dropoffLat ?? body.dropoff_lat ?? null,
    dropoff_lng: body.dropoffLng ?? body.dropoff_lng ?? null,
  };
  state.rideRequests.set(id, ride);
  scheduleAutoAssign(id);
  res.status(201).json(ride);
});

/** GET /ride-requests — list all rides, optional ?status= filter */
rideRequestsRouter.get('/', (req, res) => {
  const list = allRides();
  const status = req.query.status;
  res.json(status ? list.filter(r => r.status === status) : list);
});

/** GET /ride-requests/room/:roomNumber/active — single active ride for room (guest polling) */
rideRequestsRouter.get('/room/:roomNumber/active', (req, res) => {
  const room = String(req.params.roomNumber);
  const ride = allRides().find(
    r => String(r.room_number) === room && ACTIVE_STATUSES.has(r.status)
  );
  if (!ride) return res.status(404).json({ error: 'No active ride' });
  res.json(ride);
});

/** GET /ride-requests/room/:roomNumber/active-count */
rideRequestsRouter.get('/room/:roomNumber/active-count', (req, res) => {
  const room = String(req.params.roomNumber);
  const activeCount = allRides().filter(
    r => String(r.room_number) === room && ACTIVE_STATUSES.has(r.status)
  ).length;
  res.json({ roomNumber: room, activeCount, limit: 3, remaining: Math.max(0, 3 - activeCount) });
});

/** DELETE /ride-requests/room/:roomNumber/all-active — cancel all active rides for a room */
rideRequestsRouter.delete('/room/:roomNumber/all-active', (req, res) => {
  const room = String(req.params.roomNumber);
  let deleted = 0;
  for (const r of allRides()) {
    if (String(r.room_number) === room && ACTIVE_STATUSES.has(r.status)) {
      state.rideRequests.delete(r.id);
      deleted++;
    }
  }
  res.json({ deleted });
});

/** GET /ride-requests/:id — single ride */
rideRequestsRouter.get('/:id', (req, res) => {
  const ride = findRide(req.params.id);
  if (!ride) return res.status(404).json({ error: 'Not found' });
  res.json(ride);
});

/** PUT /ride-requests/:id — full update (frontend uses PUT, not PATCH) */
rideRequestsRouter.put('/:id', (req, res) => {
  const ride = findRide(req.params.id);
  if (!ride) return res.status(404).json({ error: 'Not found' });
  Object.assign(ride, req.body);
  if (req.body.status === 'COMPLETED') {
    ride.completedAt = Date.now();
    ride.completed_at = new Date(ride.completedAt).toISOString();
  }
  res.json(ride);
});

/** PATCH /ride-requests/:id — partial update (also support for completeness) */
rideRequestsRouter.patch('/:id', (req, res) => {
  const ride = findRide(req.params.id);
  if (!ride) return res.status(404).json({ error: 'Not found' });
  Object.assign(ride, req.body);
  if (req.body.status === 'COMPLETED') {
    ride.completedAt = Date.now();
    ride.completed_at = new Date(ride.completedAt).toISOString();
  }
  res.json(ride);
});

/** DELETE /ride-requests/:id — cancel a single ride */
rideRequestsRouter.delete('/:id', (req, res) => {
  const ride = findRide(req.params.id);
  if (!ride) return res.status(404).json({ error: 'Not found' });
  state.rideRequests.delete(ride.id);
  res.json({ ok: true });
});
