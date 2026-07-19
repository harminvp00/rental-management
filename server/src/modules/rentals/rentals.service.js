import * as rentalsRepo from './rentals.repository.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError } from '../../common/errors/AppError.js';

export const listRentals = async (filters = {}) => {
  return await rentalsRepo.findMany(filters);
};

export const getRentalById = async (id) => {
  const rental = await rentalsRepo.findById(id);
  if (!rental) {
    throw new NotFoundError('Rental order not found');
  }
  return rental;
};

export const updateOrderStatus = async (id, status, userId) => {
  const rental = await getRentalById(id);

  // Validate state transitions
  const currentStatus = rental.status;
  if (currentStatus === 'CANCELLED') {
    throw new BadRequestError('Cannot update status of a cancelled order');
  }
  if (currentStatus === 'COMPLETED') {
    throw new BadRequestError('Cannot update status of a completed order');
  }

  // Update order status transactionally
  return await prisma.$transaction(async (tx) => {
    const updatedOrder = await tx.rentalOrder.update({
      where: { id },
      data: { status, updatedBy: userId }
    });

    // If transitioned to CANCELLED, release physical inventory assets
    if (status === 'CANCELLED') {
      const items = await tx.rentalOrderItem.findMany({
        where: { rentalOrderId: id }
      });

      for (const item of items) {
        // Mark item status cancelled
        await tx.rentalOrderItem.update({
          where: { id: item.id },
          data: { itemStatus: 'CANCELLED' }
        });

        // Set physical asset back to AVAILABLE
        await tx.inventoryItem.update({
          where: { id: item.inventoryItemId },
          data: { status: 'AVAILABLE' }
        });

        // Terminate any active reservations
        await tx.reservation.updateMany({
          where: { inventoryItemId: item.inventoryItemId, status: 'CONFIRMED' },
          data: { status: 'CANCELLED' }
        });
      }
    }

    // If transitioned to PICKED_UP or ACTIVE, update itemStatus and asset status to RENTED
    if (status === 'PICKED_UP' || status === 'ACTIVE') {
      const items = await tx.rentalOrderItem.findMany({
        where: { rentalOrderId: id }
      });

      for (const item of items) {
        await tx.rentalOrderItem.update({
          where: { id: item.id },
          data: { itemStatus: 'PICKED_UP' }
        });

        await tx.inventoryItem.update({
          where: { id: item.inventoryItemId },
          data: { status: 'RENTED' }
        });
      }
    }

    return updatedOrder;
  });
};

export const cancelOrder = async (id, userId) => {
  return await updateOrderStatus(id, 'CANCELLED', userId);
};
