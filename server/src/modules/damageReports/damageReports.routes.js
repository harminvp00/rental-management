import { Router } from 'express';
import * as damageReportsController from './damageReports.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';

const router = Router();

// Only admin/employee can manage damage reports
router.use(authenticateToken);
router.use(requireRole('ADMIN', 'EMPLOYEE'));

router.get('/', damageReportsController.listDamageReports);
router.get('/:id', damageReportsController.getDamageReportById);
router.post('/', damageReportsController.createDamageReport);

export default router;
