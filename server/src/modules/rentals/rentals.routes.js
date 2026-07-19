import { Router } from 'express';
import * as rentalsController from './rentals.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';

const router = Router();

// All rental orders routes require authentication
router.use(authenticateToken);

router.get('/', rentalsController.listRentals);
router.get('/:id', rentalsController.getRentalById);
router.post('/:id/cancel', rentalsController.cancelOrder);

// Status updates restricted to Admin / Employee
router.put('/:id/status', requireRole('ADMIN', 'EMPLOYEE'), rentalsController.updateOrderStatus);

export default router;
