import { Router } from 'express';

export const resortUiConfigRouter = Router();

// GET /resort-ui-config/active
// Returns null so frontend falls back to getDefaultResortConfig()
resortUiConfigRouter.get('/active', (_req, res) => {
  res.json(null);
});
