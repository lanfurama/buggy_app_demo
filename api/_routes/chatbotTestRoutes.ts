import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { testController } from '../_controllers/chatbot/testController.js';

const testLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'Too many test requests. Please wait a moment and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const router = Router();

router.post('/', testLimiter, testController.runTest);
router.get('/logs', testController.getLogs);

export default router;
