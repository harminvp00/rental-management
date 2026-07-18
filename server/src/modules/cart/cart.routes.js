import { Router } from 'express';
import * as cartController from './cart.controller.js';
import { authenticateToken } from '../../common/middleware/authenticate.js';
import { validateRequest } from '../../common/middleware/validateRequest.js';
import { addCartItemSchema, updateCartItemSchema, checkoutCartSchema } from './cart.validation.js';

const router = Router();

// All cart actions require authenticated user session
router.use(authenticateToken);

router.get('/', cartController.getCart);
router.post('/items', validateRequest(addCartItemSchema), cartController.addCartItem);
router.put('/items/:id', validateRequest(updateCartItemSchema), cartController.updateCartItem);
router.delete('/items/:id', cartController.removeCartItem);
router.post('/sweep', cartController.sweepExpiredHolds);
router.post('/checkout', validateRequest(checkoutCartSchema), cartController.checkoutCart);

export default router;
