import { Router } from 'express';
import * as variantsController from './productVariants.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireFeaturePermission } from '../../common/middleware/authorize.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { createVariantSchema, updateVariantSchema } from './productVariants.validation.js';
import { upload } from '../../common/middleware/upload.js';

const router = Router({ mergeParams: true });

// For endpoints mounted at: /products/:productId/variants
router.get('/', variantsController.listProductVariants);
router.post(
  '/',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  validateRequest(createVariantSchema),
  variantsController.createVariant
);

// For endpoints mounted at: /variants
router.get('/:id', variantsController.getVariant);
router.put(
  '/:id',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  validateRequest(updateVariantSchema),
  variantsController.updateVariant
);
router.delete(
  '/:id',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  variantsController.deleteVariant
);
router.post(
  '/:id/images',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  upload.single('image'),
  variantsController.uploadVariantImage
);

export default router;
