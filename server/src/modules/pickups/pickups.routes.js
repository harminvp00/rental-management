import { Router } from 'express';
import * as pickupsController from './pickups.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';

const router = Router();

// All pickups management requires authenticated employee sessions
router.use(authenticateToken);
router.use(requireRole('ADMIN', 'EMPLOYEE'));

router.get('/', pickupsController.listPickups);
router.get('/:id', pickupsController.getPickupById);
router.put('/:id/assign', pickupsController.assignPickup);
router.put('/:id/complete', pickupsController.completePickup);

export default router;
