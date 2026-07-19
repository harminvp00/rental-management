import * as cartService from './cart.service.js';
import { sendSuccess } from '../../common/utils/response.js';
import { prisma } from '../../config/database.js';

export const toCartItemDTO = (item) => {
  const variant = item.productVariant;
  const primaryImg = variant.images?.find(img => img.isPrimary) || variant.images?.[0] || null;
  
  return {
    id: item.id,
    productVariantId: item.productVariantId,
    rentalPeriodId: item.rentalPeriodId,
    startDate: item.startDate,
    endDate: item.endDate,
    quantity: item.quantity,
    rentalPeriodCode: item.rentalPeriod.code,
    variantSku: variant.sku,
    variantBrand: variant.brand,
    productName: variant.product.name,
    imageUrl: primaryImg ? primaryImg.imageUrl : null,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    reservations: item.reservations ? item.reservations.map(r => ({
      id: r.id,
      expiresAt: r.expiresAt,
      status: r.status
    })) : []
  };
};

export const toCartDTO = (cart) => {
  if (!cart) return null;
  return {
    id: cart.id,
    customerId: cart.customerId,
    status: cart.status,
    items: cart.items ? cart.items.map(toCartItemDTO) : []
  };
};

export const getCart = async (req, res, next) => {
  try {
    const customerId = req.user.id;
    const cart = await cartService.getOrCreateCart(customerId);
    
    // Retrieve minutes value from DB settings table
    const holdSetting = await prisma.setting.findFirst({
      where: { key: 'temporary_hold_duration_minutes' }
    });
    const holdDurationMinutes = holdSetting ? Number(holdSetting.value) : 15;

    let expiresAt = null;
    if (cart.items && cart.items.length > 0) {
      const times = cart.items.map(item => new Date(item.updatedAt || item.createdAt).getTime());
      const maxTime = Math.max(...times);
      expiresAt = new Date(maxTime + holdDurationMinutes * 60 * 1000).toISOString();
    }

    const cartDTO = toCartDTO(cart);
    return sendSuccess(res, 200, 'Shopping cart retrieved successfully', {
      ...cartDTO,
      holdDurationMinutes,
      expiresAt
    });
  } catch (error) {
    return next(error);
  }
};

export const addCartItem = async (req, res, next) => {
  try {
    const customerId = req.user.id;
    const cartItem = await cartService.addCartItem(customerId, req.body);
    return sendSuccess(res, 201, 'Item added to cart with hold reservation', cartItem);
  } catch (error) {
    return next(error);
  }
};

export const updateCartItem = async (req, res, next) => {
  try {
    const customerId = req.user.id;
    const updated = await cartService.updateCartItem(customerId, req.params.id, req.body);
    return sendSuccess(res, 200, 'Cart item updated successfully', updated);
  } catch (error) {
    return next(error);
  }
};

export const removeCartItem = async (req, res, next) => {
  try {
    const customerId = req.user.id;
    await cartService.removeCartItem(customerId, req.params.id);
    return sendSuccess(res, 200, 'Item removed from cart, reservation released', null);
  } catch (error) {
    return next(error);
  }
};

export const sweepExpiredHolds = async (req, res, next) => {
  try {
    const expiredCount = await cartService.expireAllReservations();
    return sendSuccess(res, 200, 'Expired reservations swept successfully', { expiredCount });
  } catch (error) {
    return next(error);
  }
};

export const checkoutCart = async (req, res, next) => {
  try {
    const customerId = req.user.id;
    const order = await cartService.checkoutCart(customerId, req.body);
    return sendSuccess(res, 201, 'Rental order successfully placed and payment processed', order);
  } catch (error) {
    return next(error);
  }
};
