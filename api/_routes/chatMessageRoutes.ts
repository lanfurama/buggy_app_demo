import { Router } from 'express';
import { chatMessageController } from '../_controllers/chatMessageController.js';

const router = Router();

router.get('/', chatMessageController.getAll);
router.get('/user/:userId', chatMessageController.getByUserId);
router.get('/room/:roomNumber', chatMessageController.getByRoomNumber);
router.get('/room/:roomNumber/unread', chatMessageController.getUnreadCount);
router.get('/unread/batch', chatMessageController.getBatchUnreadCounts);
router.get('/:id', chatMessageController.getById);
router.post('/', chatMessageController.create);
router.post('/room/:roomNumber/mark-read', chatMessageController.markAsRead);
router.delete('/room/:roomNumber', chatMessageController.clearByRoom);
router.delete('/:id', chatMessageController.delete);

export default router;

