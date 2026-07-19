import { Router } from 'express';
import * as dashboardController from './dashboard.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';

const router = Router();

// Only admin/employee can view operational dashboard analytics
router.use(authenticateToken);
router.use(requireRole('ADMIN', 'EMPLOYEE'));

router.get('/', dashboardController.getMetrics);

export default router;
