import { Router } from 'express';
import { state } from '../state.js';

export const menuItemsRouter = Router();

// GET /menu-items?category=Dining&type=DINING&language=en
menuItemsRouter.get('/', (req, res) => {
  const { category, type, language } = req.query;
  let list = state.menuItems;

  // Support both ?category= (frontend menuService.ts) and ?type= query params
  if (category) {
    list = list.filter(m => m.category === category);
  } else if (type) {
    list = list.filter(m => m.type === type);
  }

  // language param accepted but ignored — single language mock
  res.json(list);
});
