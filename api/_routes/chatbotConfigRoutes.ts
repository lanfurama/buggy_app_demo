import { Router } from 'express';
import { configController } from '../_controllers/chatbot/configController.js';

const router = Router();

router.get('/', configController.getAll);
router.post('/deactivate-all', configController.deactivateAll);
router.post('/', configController.create);
router.put('/:id', configController.update);
router.delete('/:id', configController.delete);
router.post('/:id/activate', configController.activate);

export default router;
