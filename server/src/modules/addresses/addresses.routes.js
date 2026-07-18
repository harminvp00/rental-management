import { Router } from 'express';
import * as addressController from './addresses.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { createAddressSchema, updateAddressSchema } from './addresses.validation.js';

const router = Router();

router.use(authenticateToken);

router.get('/', addressController.getAddresses);
router.post('/', validateRequest(createAddressSchema), addressController.createAddress);
router.put('/:id', validateRequest(updateAddressSchema), addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);

export default router;
