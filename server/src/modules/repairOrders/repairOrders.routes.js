import { Router } from 'express';
import * as repairOrdersController from './repairOrders.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';

const router = Router();

// Only admin/employee can manage repair orders
router.use(authenticateToken);
router.use(requireRole('ADMIN', 'EMPLOYEE'));

router.get('/', repairOrdersController.listRepairOrders);
router.get('/:id', repairOrdersController.getRepairOrderById);
router.post('/', repairOrdersController.createRepairOrder);
router.put('/:id/status', repairOrdersController.updateRepairStatus);

export default router;
