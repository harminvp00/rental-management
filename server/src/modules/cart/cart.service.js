import * as cartRepo from './cart.repository.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError, ConflictError } from '../../common/errors/AppError.js';

export const getOrCreateCart = async (customerId) => {
  let cart = await cartRepo.findActiveCartByCustomerId(customerId);
  if (!cart) {
    cart = await cartRepo.createCart(customerId);
    cart = await cartRepo.findActiveCartByCustomerId(customerId);
  }
  return cart;
};

export const addCartItem = async (customerId, data) => {
  const cart = await getOrCreateCart(customerId);

  // Directly insert item to shopping cart without holding reservation locks
  const cartItem = await cartRepo.addCartItem(cart.id, data);
  return cartItem;
};

export const updateCartItem = async (customerId, itemId, data) => {
  const item = await cartRepo.findItemById(itemId);
  if (!item || item.cart.customerId !== customerId) {
    throw new NotFoundError('Cart item not found');
  }

  // Simply update dates/quantities on cart item
  const updateData = {};
  if (data.startDate) updateData.startDate = data.startDate;
  if (data.endDate) updateData.endDate = data.endDate;
  if (data.quantity !== undefined) updateData.quantity = data.quantity;

  return await cartRepo.updateCartItem(itemId, updateData);
};

export const removeCartItem = async (customerId, itemId) => {
  const item = await cartRepo.findItemById(itemId);
  if (!item || item.cart.customerId !== customerId) {
    throw new NotFoundError('Cart item not found');
  }

  // Directly delete Cart Item
  return await cartRepo.deleteCartItem(itemId);
};

export const expireAllReservations = async () => {
  // Directly trigger DB sweep function
  const result = await prisma.$queryRaw`
    SELECT fn_expire_reservations() as expired_count;
  `;
  return result[0]?.expired_count || 0;
};

export const checkoutCart = async (customerId, checkoutData) => {
  // 1. Fetch active cart with items
  const cart = await cartRepo.findActiveCartByCustomerId(customerId);
  if (!cart || !cart.items || cart.items.length === 0) {
    throw new BadRequestError('Cannot checkout an empty or inactive shopping cart');
  }

  // Calculate order bounds based on cart items
  const dates = cart.items.map(item => ({
    start: new Date(item.startDate),
    end: new Date(item.endDate)
  }));
  const minStart = new Date(Math.min(...dates.map(d => d.start.getTime())));
  const maxEnd = new Date(Math.max(...dates.map(d => d.end.getTime())));

  // Calculate prices
  let subtotalAmount = 0;
  const orderItemsData = [];

  for (const item of cart.items) {
    const resolved = await prisma.priceListItem.findFirst({
      where: {
        productVariantId: item.productVariantId,
        rentalPeriodId: item.rentalPeriodId
      }
    });
    const price = resolved ? Number(resolved.price) : 100;
    const itemTotal = price * item.quantity;
    subtotalAmount += itemTotal;

    orderItemsData.push({
      item,
      price,
      quantity: item.quantity,
      startDate: item.startDate,
      endDate: item.endDate
    });
  }

  // Calculate standard deposit (e.g. 500 per item)
  const depositAmount = 500 * cart.items.reduce((acc, i) => acc + i.quantity, 0);
  const totalAmount = subtotalAmount + depositAmount;

  // Generate unique order number
  const count = await prisma.rentalOrder.count();
  const orderNumber = `ORD-2026-${String(count + 1).padStart(5, '0')}`;

  // Execute in a database transaction
  const order = await prisma.$transaction(async (tx) => {
    // A. Create Rental Order
    const createdOrder = await tx.rentalOrder.create({
      data: {
        orderNumber,
        customerId,
        status: 'CONFIRMED', // Confirmed directly once checkout payment succeeds
        startDate: minStart,
        endDate: maxEnd,
        subtotalAmount,
        depositAmount,
        totalAmount,
        createdBy: customerId
      }
    });

    // B. Run Reservations and Create Order Items
    for (const data of orderItemsData) {
      for (let i = 0; i < data.quantity; i++) {
        let reservationId;
        try {
          // Run database reservation hold trigger function on the spot
          const result = await tx.$queryRaw`
            SELECT fn_reserve_inventory_item(
              ${customerId}::uuid,
              ${data.item.productVariantId}::uuid,
              ${new Date(data.startDate)}::timestamptz,
              ${new Date(data.endDate)}::timestamptz
            ) as id;
          `;
          
          if (!result || !result[0] || !result[0].id) {
            throw new Error('No available stock');
          }
          reservationId = result[0].id;
        } catch (dbErr) {
          const rawMsg = dbErr.message || '';
          if (rawMsg.includes('No available physical assets') || rawMsg.includes('P0001')) {
            throw new ConflictError(`Out of stock: No physical assets available in inventory for variant SKU ${data.item.productVariant.sku} during the selected rental dates.`);
          }
          throw new ConflictError(`Failed to reserve stock for variant SKU ${data.item.productVariant.sku}: ${dbErr.meta?.message || 'Insufficient inventory available'}`);
        }

        const reservation = await tx.reservation.findUnique({
          where: { id: reservationId }
        });

        if (!reservation) {
          throw new ConflictError(`Failed to retrieve generated hold reservation for variant SKU ${data.item.productVariant.sku}.`);
        }

        // Create Order Item
        await tx.rentalOrderItem.create({
          data: {
            rentalOrderId: createdOrder.id,
            inventoryItemId: reservation.inventoryItemId,
            productVariantId: data.item.productVariantId,
            rentalPeriodId: data.item.rentalPeriodId,
            unitPrice: data.price,
            startDate: data.item.startDate,
            endDate: data.item.endDate,
            itemStatus: 'RESERVED'
          }
        });

        // Set reservation to CONVERTED
        await tx.reservation.update({
          where: { id: reservation.id },
          data: { status: 'CONVERTED' }
        });

        // Update inventory item to RENTED
        await tx.inventoryItem.update({
          where: { id: reservation.inventoryItemId },
          data: {
            status: 'RENTED',
            currentReservationId: null
          }
        });
      }
    }

    // C. Create Simulated Payment record
    await tx.payment.create({
      data: {
        rentalOrderId: createdOrder.id,
        amount: totalAmount,
        method: checkoutData.paymentMethod || 'CARD',
        referenceNumber: `TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'SUCCESS',
        paidAt: new Date()
      }
    });

    // D. Create Security Deposit record
    await tx.securityDeposit.create({
      data: {
        rentalOrderId: createdOrder.id,
        amount: depositAmount,
        status: 'HELD',
        heldAt: new Date()
      }
    });

    // E. Clear Cart Items
    await tx.shoppingCartItem.deleteMany({
      where: { cartId: cart.id }
    });

    // F. Update Cart Status
    await tx.shoppingCart.update({
      where: { id: cart.id },
      data: { status: 'CHECKED_OUT' }
    });

    // G. Create Pickup Task
    await tx.pickupTask.create({
      data: {
        rentalOrderId: createdOrder.id,
        scheduledAt: minStart,
        status: 'SCHEDULED'
      }
    });

    // H. Create Return Task
    await tx.returnTask.create({
      data: {
        rentalOrderId: createdOrder.id,
        scheduledAt: maxEnd,
        status: 'SCHEDULED'
      }
    });

    return createdOrder;
  });

  return order;
};
