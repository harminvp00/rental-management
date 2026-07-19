import * as pickupsRepo from './pickups.repository.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError } from '../../common/errors/AppError.js';

export const listPickups = async (filters = {}) => {
  return await pickupsRepo.findMany(filters);
};

export const getPickupById = async (id) => {
  const task = await pickupsRepo.findById(id);
  if (!task) {
    throw new NotFoundError('Pickup task not found');
  }
  return task;
};

export const assignPickup = async (id, employeeId, userId) => {
  const task = await getPickupById(id);
  if (task.status === 'COMPLETED' || task.status === 'CANCELLED') {
    throw new BadRequestError(`Cannot assign a pickup task that is already ${task.status.toLowerCase()}`);
  }

  return await pickupsRepo.update(id, {
    assignedEmployeeId: employeeId,
    updatedBy: userId
  });
};

export const completePickup = async (id, notes, userId) => {
  const task = await getPickupById(id);
  if (task.status !== 'SCHEDULED' && task.status !== 'IN_PROGRESS') {
    throw new BadRequestError(`Cannot complete a pickup task in ${task.status.toLowerCase()} status`);
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Update task to completed
    const updatedTask = await tx.pickupTask.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        notes,
        updatedBy: userId
      }
    });

    // 2. Update order status to PICKED_UP
    await tx.rentalOrder.update({
      where: { id: task.rentalOrderId },
      data: {
        status: 'PICKED_UP',
        updatedBy: userId
      }
    });

    // 3. Update all order items to PICKED_UP status and update physical inventory to RENTED
    const items = await tx.rentalOrderItem.findMany({
      where: { rentalOrderId: task.rentalOrderId }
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

    return updatedTask;
  });
};
