import { Router } from 'express';
import * as categoriesController from './categories.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireFeaturePermission } from '../../common/middleware/authorize.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { createCategorySchema, updateCategorySchema } from './categories.validation.js';

const router = Router();

// Public routes
router.get('/', categoriesController.listCategories);
router.get('/:id', categoriesController.getCategory);

// Protected routes (requires CATALOG_MANAGE permission)
router.post(
  '/',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  validateRequest(createCategorySchema),
  categoriesController.createCategory
);

router.put(
  '/:id',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  validateRequest(updateCategorySchema),
  categoriesController.updateCategory
);

router.delete(
  '/:id',
  authenticateToken,
  requireFeaturePermission('CATALOG_MANAGE'),
  categoriesController.deleteCategory
);

export default router;
