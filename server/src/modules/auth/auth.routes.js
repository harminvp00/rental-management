import { Router } from 'express';
import * as authController from './auth.controller.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { registerSchema, loginSchema } from './auth.validation.js';

const router = Router();

router.post('/register', validateRequest(registerSchema), authController.register);
router.post('/login', validateRequest(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

export default router;
