import { Router } from 'express';
import { embeddingController } from '../_controllers/chatbot/embeddingController.js';

const router = Router();

router.get('/status', embeddingController.status);
router.get('/config', embeddingController.getConfig);
router.put('/config', embeddingController.saveConfig);
router.post('/rebuild', embeddingController.rebuild);
router.delete('/clear', embeddingController.clear);

export default router;
