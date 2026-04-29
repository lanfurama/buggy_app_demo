import { Router } from 'express';
import { state } from '../state.js';

export const eventsRouter = Router();

// GET /resort-events?language=en
eventsRouter.get('/', (_req, res) => {
  // language param accepted but ignored — single language mock
  res.json(state.events);
});
