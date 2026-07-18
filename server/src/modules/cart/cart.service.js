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

  // 1. Run reservations via database FOR UPDATE SKIP LOCKED trigger logic
  const reservationIds = [];
  try {
    for (let i = 0; i < data.quantity; i++) {
      const result = await prisma.$queryRaw`
        SELECT fn_reserve_inventory_item(
          ${customerId}::uuid,
          ${data.productVariantId}::uuid,
          ${new Date(data.startDate)}::timestamptz,
          ${new Date(data.endDate)}::timestamptz
        ) as id;
      `;
      if (result && result[0] && result[0].id) {
        reservationIds.push(result[0].id);
      }
    }
  } catch (error) {
    // Release any already created reservations in this batch if it failed partway
    if (reservationIds.length > 0) {
      await prisma.$executeRawUnsafe(`
        UPDATE inventory_items
        SET status = 'AVAILABLE', current_reservation_id = NULL
        WHERE current_reservation_id IN (${reservationIds.map(id => `'${id}'`).join(',')});
      `);
      await prisma.$executeRawUnsafe(`
        UPDATE reservations
        SET status = 'CANCELLED'
        WHERE id IN (${reservationIds.map(id => `'${id}'`).join(',')});
      `);
    }
    throw new ConflictError(error.message || 'Required quantity of available inventory assets could not be reserved');
  }

  // 2. Add item to shopping cart
  const cartItem = await cartRepo.addCartItem(cart.id, data);

  // 3. Link reservations to this shopping cart item
  await prisma.reservation.updateMany({
    where: {
      id: { in: reservationIds }
    },
    data: {
      cartItemId: cartItem.id
    }
  });

  return cartItem;
};

export const updateCartItem = async (customerId, itemId, data) => {
  const item = await cartRepo.findItemById(itemId);
  if (!item || item.cart.customerId !== customerId) {
    throw new NotFoundError('Cart item not found');
  }

  // If date or quantity changes, release old holds and acquire new locks
  if (data.quantity !== undefined || data.startDate || data.endDate) {
    const newQty = data.quantity !== undefined ? data.quantity : item.quantity;
    const newStart = data.startDate ? data.startDate : item.startDate.toISOString();
    const newEnd = data.endDate ? data.endDate : item.endDate.toISOString();
    const variantId = item.productVariantId;

    // 1. Release existing reservations
    const oldReservations = await prisma.reservation.findMany({
      where: { cartItemId: itemId }
    });
    const oldIds = oldReservations.map(r => r.id);

    if (oldIds.length > 0) {
      await prisma.$executeRawUnsafe(`
        UPDATE inventory_items
        SET status = 'AVAILABLE', current_reservation_id = NULL
        WHERE current_reservation_id IN (${oldIds.map(id => `'${id}'`).join(',')});
      `);
      await prisma.$executeRawUnsafe(`
        UPDATE reservations
        SET status = 'CANCELLED'
        WHERE id IN (${oldIds.map(id => `'${id}'`).join(',')});
      `);
    }

    // 2. Lock new reservations matching updated quantity & dates
    const reservationIds = [];
    try {
      for (let i = 0; i < newQty; i++) {
        const result = await prisma.$queryRaw`
          SELECT fn_reserve_inventory_item(
            ${customerId}::uuid,
            ${variantId}::uuid,
            ${new Date(newStart)}::timestamptz,
            ${new Date(newEnd)}::timestamptz
          ) as id;
        `;
        if (result && result[0] && result[0].id) {
          reservationIds.push(result[0].id);
        }
      }
    } catch (error) {
      throw new ConflictError('Cannot update cart item: Available inventory stock limit exceeded');
    }

    // 3. Update cart item details
    const updated = await cartRepo.updateCartItem(itemId, {
      startDate: newStart,
      endDate: newEnd,
      quantity: newQty
    });

    // 4. Link new reservations
    await prisma.reservation.updateMany({
      where: {
        id: { in: reservationIds }
      },
      data: {
        cartItemId: itemId
      }
    });

    return updated;
  }

  return await cartRepo.updateCartItem(itemId, data);
};

export const removeCartItem = async (customerId, itemId) => {
  const item = await cartRepo.findItemById(itemId);
  if (!item || item.cart.customerId !== customerId) {
    throw new NotFoundError('Cart item not found');
  }

  // 1. Release reservations
  const reservations = await prisma.reservation.findMany({
    where: { cartItemId: itemId }
  });
  const ids = reservations.map(r => r.id);

  if (ids.length > 0) {
    await prisma.$executeRawUnsafe(`
      UPDATE inventory_items
      SET status = 'AVAILABLE', current_reservation_id = NULL
      WHERE current_reservation_id IN (${ids.map(id => `'${id}'`).join(',')});
    `);
    await prisma.$executeRawUnsafe(`
      UPDATE reservations
      SET status = 'CANCELLED'
      WHERE id IN (${ids.map(id => `'${id}'`).join(',')});
    `);
  }

  // 2. Delete Cart Item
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
  // 1. Fetch active cart with items and their reservations
  const cart = await cartRepo.findActiveCartByCustomerId(customerId);
  if (!cart || !cart.items || cart.items.length === 0) {
    throw new BadRequestError('Cannot checkout an empty or inactive shopping cart');
  }

  // 2. Validate that the cart items still have active PENDING reservations
  const pendingReservations = [];
  for (const item of cart.items) {
    const activeRes = item.reservations?.filter(r => r.status === 'PENDING') || [];
    if (activeRes.length < item.quantity) {
      throw new ConflictError(`Hold reservation expired or lost for variant SKU ${item.productVariant.sku}. Please re-add to cart.`);
    }
    pendingReservations.push(...activeRes);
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

    // B. Create Rental Order Items & Update Inventory + Reservations
    for (const data of orderItemsData) {
      const activeRes = data.item.reservations?.filter(r => r.status === 'PENDING') || [];
      
      for (let i = 0; i < data.quantity; i++) {
        const reservation = activeRes[i];
        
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

    return createdOrder;
  });

  return order;
};
