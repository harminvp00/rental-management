import { Router } from 'express';
import * as paymentsController from './payments.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';

const router = Router();

// Only admin/employee can audit payment logs
router.use(authenticateToken);
router.use(requireRole('ADMIN', 'EMPLOYEE'));

router.get('/', paymentsController.listPayments);
router.get('/security-deposits', paymentsController.listSecurityDeposits);

export default router;
