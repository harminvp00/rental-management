import { Router } from 'express';
import * as returnsController from './returns.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';

const router = Router();

// All returns management requires authenticated employee sessions
router.use(authenticateToken);
router.use(requireRole('ADMIN', 'EMPLOYEE'));

router.get('/', returnsController.listReturns);
router.get('/:id', returnsController.getReturnById);
router.put('/:id/assign', returnsController.assignReturn);
router.put('/:id/complete', returnsController.completeReturn);

export default router;
