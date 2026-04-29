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
 * GET /users/drivers/locations
 * Returns all DRIVER users with current GPS position in snake_case format.
 * Frontend: getDriversWithLocations() maps current_lat/current_lng fields.
 */
usersRouter.get('/drivers/locations', (req, res) => {
  const list = [];
  for (const u of state.users.values()) {
    if (u.role !== 'DRIVER') continue;
    const pos = state.driverPositions.get(u.id) || state.driverPositions.get(Number(u.id)) || state.driverPositions.get(String(u.id));
    list.push({
      id: u.id,
      role: u.role,
      last_name: u.lastName,
      full_name: u.fullName,
      room_number: u.roomNumber,
      department: u.department,
      language: u.language,
      vehicle_type: u.vehicleType,
      status: u.status,
      current_lat: pos ? String(pos.lat) : null,
      current_lng: pos ? String(pos.lng) : null,
      location_updated_at: pos ? new Date(pos.updatedAt).toISOString() : null,
    });
  }
  res.json(list);
});

/**
 * PUT /users/:id/location
 * Update driver GPS coordinates (called by driver app on GPS tick).
 */
usersRouter.put('/:id/location', (req, res) => {
  const { lat, lng } = req.body || {};
  const u = findUserById(req.params.id);
  if (!u) return res.status(404).json({ error: 'User not found' });
  // driverPositions may be keyed by numeric or string id — find and update in place
  const numId = Number(u.id);
  const existing = state.driverPositions.get(numId) || state.driverPositions.get(u.id) || state.driverPositions.get(String(u.id));
  const pos = existing || { lat, lng, updatedAt: Date.now() };
  pos.lat = lat;
  pos.lng = lng;
  pos.updatedAt = Date.now();
  // Ensure both keys point to same object
  state.driverPositions.set(numId, pos);
  state.driverPositions.set(u.id, pos);
  return res.json({ ok: true });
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
