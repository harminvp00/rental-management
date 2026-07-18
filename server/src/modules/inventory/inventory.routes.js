import { Router } from 'express';
import * as inventoryController from './inventory.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { requireFeaturePermission } from '../../common/middleware/authorize.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { createInventorySchema, updateInventorySchema, listInventoryQuerySchema } from './inventory.validation.js';

const router = Router();

// Apply auth and INVENTORY_MANAGE permission globally to all inventory endpoints
router.use(authenticateToken);
router.use(requireFeaturePermission('INVENTORY_MANAGE'));

router.get('/', validateRequest(listInventoryQuerySchema), inventoryController.listInventory);
router.get('/:id', inventoryController.getInventoryItem);
router.post('/', validateRequest(createInventorySchema), inventoryController.createInventoryItem);
router.put('/:id', validateRequest(updateInventorySchema), inventoryController.updateInventoryItem);
router.delete('/:id', inventoryController.deleteInventoryItem);

export default router;
