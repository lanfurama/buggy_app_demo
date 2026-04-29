import { Router } from 'express';
import { knowledgeController, upload } from '../_controllers/chatbot/knowledgeController.js';

const router = Router();

router.get('/', knowledgeController.getAll);
router.post('/', knowledgeController.create);
router.put('/:id', knowledgeController.update);
router.delete('/:id', knowledgeController.delete);
router.patch('/:id/toggle', knowledgeController.toggle);
router.post('/upload', upload.single('file'), knowledgeController.uploadFile);
router.post('/from-text', knowledgeController.fromText);
router.post('/from-url', knowledgeController.fromUrl);

export default router;
