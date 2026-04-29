import { Router } from 'express';
import { state } from '../state.js';

export const driversRouter = Router();

/**
 * GET /drivers
 * List all drivers with position info (camelCase for internal use).
 */
driversRouter.get('/', (_req, res) => {
  const list = [...state.drivers.values()].map(d => {
    const { password: _, ...safe } = d;
    const pos = state.driverPositions.get(d.id) || state.driverPositions.get(String(d.id));
    return { ...safe, position: pos };
  });
  res.json(list);
});

driversRouter.patch('/:id/location', (req, res) => {
  const { lat, lng } = req.body || {};
  const driver = findDriver(req.params.id);
  if (!driver) return res.status(404).json({ error: 'Driver not found' });
  state.driverPositions.set(driver.id, { lat, lng, updatedAt: Date.now() });
  return res.json({ ok: true });
});

driversRouter.patch('/:id/status', (req, res) => {
  const driver = findDriver(req.params.id);
  if (!driver) return res.status(404).json({ error: 'Driver not found' });
  driver.status = req.body?.status || driver.status;
  res.json(driver);
});

// ─── helpers ────────────────────────────────────────────────────────────────

function findDriver(rawId) {
  const strId = String(rawId);
  for (const d of state.drivers.values()) {
    if (String(d.id) === strId) return d;
  }
  return null;
}
