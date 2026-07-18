import { Router } from 'express';
import * as userController from './users.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { updateProfileSchema, changePasswordSchema } from './users.validation.js';

const router = Router();

router.use(authenticateToken);

router.get('/profile', userController.getProfile);
router.put('/profile', validateRequest(updateProfileSchema), userController.updateProfile);
router.put('/change-password', validateRequest(changePasswordSchema), userController.changePassword);
router.get('/customers', requireRole('ADMIN', 'EMPLOYEE'), userController.getCustomersList);

export default router;
