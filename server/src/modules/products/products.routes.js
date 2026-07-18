import { Router } from 'express';
import * as productsController from './products.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireFeaturePermission } from '../../common/middleware/authorize.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { createProductSchema, updateProductSchema, listProductsQuerySchema } from './products.validation.js';
import { getVariantPrice } from '../priceLists/priceLists.controller.js';
import { getVariantPriceSchema } from '../priceLists/priceLists.validation.js';

const router = Router();

// Public routes
router.get('/', validateRequest(listProductsQuerySchema), productsController.getProductsList);
router.get('/:variantId/price', validateRequest(getVariantPriceSchema), getVariantPrice);
router.get('/:idOrSlug', productsController.getProduct);

// Protected routes (requires CATALOG_MANAGE permission)
router.post(
  '/',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  validateRequest(createProductSchema),
  productsController.createProduct
);

router.put(
  '/:id',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  validateRequest(updateProductSchema),
  productsController.updateProduct
);

router.delete(
  '/:id',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  productsController.deleteProduct
);

export default router;
