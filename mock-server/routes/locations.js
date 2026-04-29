import { Router } from 'express';
import { state } from '../state.js';

export const locationsRouter = Router();

locationsRouter.get('/', (_req, res) => {
  res.json([...state.locations.values()]);
});
