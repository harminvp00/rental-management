import { prisma } from '../../config/database.js';

export const findActiveCartByCustomerId = async (customerId) => {
  return await prisma.shoppingCart.findFirst({
    where: {
      customerId,
      status: 'ACTIVE'
    },
    include: {
      items: {
        include: {
          productVariant: {
            include: {
              product: true,
              images: {
                where: { isPrimary: true }
              }
            }
          },
          rentalPeriod: true,
          reservations: {
            where: {
              status: 'PENDING'
            }
          }
        }
      }
    }
  });
};

export const createCart = async (customerId) => {
  return await prisma.shoppingCart.create({
    data: {
      customerId,
      status: 'ACTIVE'
    }
  });
};

export const findItemById = async (itemId) => {
  return await prisma.shoppingCartItem.findUnique({
    where: { id: itemId },
    include: {
      cart: true
    }
  });
};

export const addCartItem = async (cartId, data) => {
  return await prisma.shoppingCartItem.create({
    data: {
      cartId,
      productVariantId: data.productVariantId,
      rentalPeriodId: data.rentalPeriodId,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      quantity: data.quantity || 1
    }
  });
};

export const updateCartItem = async (itemId, data) => {
  return await prisma.shoppingCartItem.update({
    where: { id: itemId },
    data: {
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      endDate: data.endDate ? new Date(data.endDate) : undefined,
      quantity: data.quantity !== undefined ? data.quantity : undefined
    }
  });
};

export const deleteCartItem = async (itemId) => {
  return await prisma.shoppingCartItem.delete({
    where: { id: itemId }
  });
};

export const clearCartItems = async (cartId) => {
  return await prisma.shoppingCartItem.deleteMany({
    where: { cartId }
  });
};
