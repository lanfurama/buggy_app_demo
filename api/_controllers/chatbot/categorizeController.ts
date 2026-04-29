import { Request, Response } from 'express';
import { getProvider } from '../../_services/aiProviderService.js';
import { configController } from './configController.js';
import logger from '../../_utils/logger.js';

const VALID_CATEGORIES = ['DINING', 'BUGGY', 'SPA', 'POOL', 'BUTLER', 'HOUSEKEEPING', 'GENERAL'];

export const categorizeController = {
  /** Categorize a guest message into a service type using the active provider. */
  async categorize(req: Request, res: Response) {
    try {
      const { message } = req.body;
      if (!message) return res.status(400).json({ error: 'message is required' });

      const config = await configController.getActiveDecrypted();
      if (!config) return res.json({ category: 'GENERAL' });

      const provider = getProvider(config);
      const prompt = `Categorize this guest request for a resort concierge into exactly one category.
Return ONLY the category name, nothing else.

Categories:
- DINING: Food, restaurants, breakfast, dinner, room service, menu.
- BUGGY: Transportation, ride, electric car, pickup, drop-off.
- SPA: Massage, treatments, wellness, relaxation.
- POOL: Swimming pool, towels, beach.
- BUTLER: Special assistance, packing, ice, personal requests.
- HOUSEKEEPING: Cleaning, towels, amenities, laundry.
- GENERAL: Greetings, general info about resort, weather, check-out time.

Text: "${message.replace(/"/g, '\\"').slice(0, 500)}"`;

      const answer = await provider.chat('You are a classification engine. Return only the category name.', prompt);
      const category = answer.trim().toUpperCase().replace(/[^A-Z]/g, '');
      res.json({ category: VALID_CATEGORIES.includes(category) ? category : 'GENERAL' });
    } catch (error: any) {
      logger.warn({ err: error }, 'Categorize fallback to GENERAL');
      res.json({ category: 'GENERAL' });
    }
  },
};
