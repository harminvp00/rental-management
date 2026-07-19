import { Router } from 'express';
import * as settingsController from './settings.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';

const router = Router();

// Settings management restricted to authenticated Admin users
router.use(authenticateToken);
router.use(requireRole('ADMIN'));

router.get('/', settingsController.listSettings);
router.put('/', settingsController.updateSetting);

export default router;
