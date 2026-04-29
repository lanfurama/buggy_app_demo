import { Router } from 'express';
import { serviceRequestController } from '../_controllers/serviceRequestController.js';
import { requireRole, requireStaff } from '../_middleware/authorize.js';

const router = Router();

// GET endpoints — any authenticated staff can view
router.get('/', requireStaff, serviceRequestController.getAll);
router.get('/room/:roomNumber', serviceRequestController.getByRoomNumber); // Guests need this for their own room
router.get('/status/:status', requireStaff, serviceRequestController.getByStatus);
router.get('/type/:type', requireStaff, serviceRequestController.getByType);
router.get('/:id', serviceRequestController.getById); // Guests need to check their own request status

// POST — any authenticated user can create (guests create service requests)
router.post('/', serviceRequestController.create);

// PUT — only staff roles can update status
router.put('/:id', requireRole(['STAFF', 'ADMIN', 'SUPERVISOR', 'RECEPTION']), serviceRequestController.update);

// DELETE — only admin/supervisor can delete
router.delete('/:id', requireRole(['ADMIN', 'SUPERVISOR']), serviceRequestController.delete);

export default router;
