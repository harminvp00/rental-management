import { Router } from 'express';
import * as quotationsController from './quotations.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { createQuotationSchema, updateQuotationSchema } from './quotations.validation.js';

const router = Router();

// All quotations routes require authenticated sessions and admin/employee roles
router.use(authenticateToken);
router.use(requireRole('ADMIN', 'EMPLOYEE'));

router.get('/', quotationsController.getQuotations);
router.get('/:id', quotationsController.getQuotation);
router.post('/', validateRequest(createQuotationSchema), quotationsController.createQuotation);
router.put('/:id', validateRequest(updateQuotationSchema), quotationsController.updateQuotation);
router.delete('/:id', quotationsController.deleteQuotation);
router.post('/:id/convert', quotationsController.convertQuotation);

export default router;
