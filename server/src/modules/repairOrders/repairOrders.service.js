import * as repairOrdersRepo from './repairOrders.repository.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError } from '../../common/errors/AppError.js';

export const listRepairOrders = async (filters = {}) => {
  return await repairOrdersRepo.findMany(filters);
};

export const getRepairOrderById = async (id) => {
  const order = await repairOrdersRepo.findById(id);
  if (!order) {
    throw new NotFoundError('Repair order not found');
  }
  return order;
};

export const createRepairOrder = async (data, userId) => {
  const { damageReportId, cost, notes } = data;

  const report = await prisma.damageReport.findUnique({
    where: { id: damageReportId }
  });

  if (!report) {
    throw new NotFoundError('Damage report not found');
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Create Repair Order
    const repair = await tx.repairOrder.create({
      data: {
        damageReportId,
        inventoryItemId: report.inventoryItemId,
        cost,
        status: 'PENDING',
        notes,
        createdBy: userId
      }
    });

    // 2. Update Damage Report Status
    await tx.damageReport.update({
      where: { id: damageReportId },
      data: { status: 'REPAIR_ORDERED', updatedBy: userId }
    });

    // 3. Update Inventory status to IN_REPAIR
    await tx.inventoryItem.update({
      where: { id: report.inventoryItemId },
      data: { status: 'IN_REPAIR' }
    });

    return repair;
  });
};

export const updateRepairStatus = async (id, status, notes, cost, userId) => {
  const repair = await getRepairOrderById(id);

  if (repair.status === 'COMPLETED' || repair.status === 'CANCELLED') {
    throw new BadRequestError(`Cannot update a repair order that is already ${repair.status.toLowerCase()}`);
  }

  const updateData = { status, updatedBy: userId };
  if (notes) updateData.notes = notes;
  if (cost !== undefined) updateData.cost = cost;

  if (status === 'IN_PROGRESS') {
    updateData.startedAt = new Date();
  }

  return await prisma.$transaction(async (tx) => {
    if (status === 'COMPLETED') {
      updateData.completedAt = new Date();

      // Restore inventory item condition and status to AVAILABLE
      await tx.inventoryItem.update({
        where: { id: repair.inventoryItemId },
        data: {
          status: 'AVAILABLE',
          condition: 'GOOD'
        }
      });

      // Update Damage Report status to RESOLVED
      await tx.damageReport.update({
        where: { id: repair.damageReportId },
        data: { status: 'RESOLVED', updatedBy: userId }
      });
    } else if (status === 'CANCELLED') {
      // Restore inventory item status to DAMAGED if repair cancelled
      await tx.inventoryItem.update({
        where: { id: repair.inventoryItemId },
        data: { status: 'DAMAGED' }
      });

      await tx.damageReport.update({
        where: { id: repair.damageReportId },
        data: { status: 'REPORTED', updatedBy: userId }
      });
    }

    return await tx.repairOrder.update({
      where: { id },
      data: updateData
    });
  });
};
