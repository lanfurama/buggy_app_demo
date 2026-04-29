import { Router } from 'express';
import { state } from '../state.js';

export const promotionsRouter = Router();

// GET /promotions?language=en
promotionsRouter.get('/', (_req, res) => {
  // language param accepted but ignored — single language mock
  res.json(state.promotions);
});
