import { Router } from 'express';
import { guestChatController } from '../_controllers/chatbot/guestChatController.js';
import { healthController } from '../_controllers/chatbot/healthController.js';
import { categorizeController } from '../_controllers/chatbot/categorizeController.js';
import { translateController } from '../_controllers/chatbot/translateController.js';

const router = Router();

router.get('/health', healthController.health);
router.post('/chat', guestChatController.chat);
router.post('/categorize', categorizeController.categorize);
router.post('/translate', translateController.translate);

export default router;
