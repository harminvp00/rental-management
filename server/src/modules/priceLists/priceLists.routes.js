import { Router } from 'express';
import * as priceListsController from './priceLists.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireRole } from '../../common/middleware/authorize.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { createPriceListSchema, updatePriceListSchema } from './priceLists.validation.js';

const router = Router();

router.post(
  '/',
  authenticateToken,
  requireRole('ADMIN'),
  validateRequest(createPriceListSchema),
  priceListsController.createPriceList
);

router.get(
  '/',
  authenticateToken,
  requireRole('ADMIN', 'EMPLOYEE'),
  priceListsController.getPriceLists
);

router.get(
  '/:id',
  authenticateToken,
  requireRole('ADMIN', 'EMPLOYEE'),
  priceListsController.getPriceList
);

router.put(
  '/:id',
  authenticateToken,
  requireRole('ADMIN'),
  validateRequest(updatePriceListSchema),
  priceListsController.updatePriceList
);

router.delete(
  '/:id',
  authenticateToken,
  requireRole('ADMIN'),
  priceListsController.deletePriceList
);

export default router;
