import { Router } from 'express';
import { resortUiConfigController } from '../_controllers/resortUiConfigController.js';

const router = Router();

router.get('/',                              resortUiConfigController.getAll);
router.get('/active',                        resortUiConfigController.getActive);
router.get('/:resortId',                     resortUiConfigController.getByResortId);
router.post('/',                             resortUiConfigController.create);
router.put('/:resortId',                     resortUiConfigController.update);
router.post('/:resortId/activate',           resortUiConfigController.activate);
router.patch('/:resortId/guest-ui',          resortUiConfigController.patchGuestUi);
router.patch('/:resortId/service-menu',      resortUiConfigController.patchServiceMenu);
router.delete('/:resortId',                  resortUiConfigController.delete);

export default router;
