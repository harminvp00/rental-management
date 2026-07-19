import * as returnsRepo from './returns.repository.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError } from '../../common/errors/AppError.js';

export const listReturns = async (filters = {}) => {
  return await returnsRepo.findMany(filters);
};

export const getReturnById = async (id) => {
  const task = await returnsRepo.findById(id);
  if (!task) {
    throw new NotFoundError('Return task not found');
  }
  return task;
};

export const assignReturn = async (id, employeeId, userId) => {
  const task = await getReturnById(id);
  if (task.status === 'COMPLETED' || task.status === 'CANCELLED') {
    throw new BadRequestError(`Cannot assign a return task that is already ${task.status.toLowerCase()}`);
  }

  return await returnsRepo.update(id, {
    assignedEmployeeId: employeeId,
    updatedBy: userId
  });
};

export const completeReturn = async (id, notes, userId) => {
  const task = await getReturnById(id);
  if (task.status !== 'SCHEDULED' && task.status !== 'IN_PROGRESS') {
    throw new BadRequestError(`Cannot complete a return task in ${task.status.toLowerCase()} status`);
  }

  return await prisma.$transaction(async (tx) => {
    const completedAt = new Date();
    const scheduledAt = new Date(task.scheduledAt);

    // 1. Update task to completed
    const updatedTask = await tx.returnTask.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedAt,
        notes,
        updatedBy: userId
      }
    });

    // 2. Fetch order items to process returns
    const items = await tx.rentalOrderItem.findMany({
      where: { rentalOrderId: task.rentalOrderId },
      include: {
        productVariant: {
          include: {
            product: true
          }
        }
      }
    });

    let totalPenalty = 0;

    // Check if order return is overdue
    const diffMs = completedAt.getTime() - scheduledAt.getTime();
    const overdueHours = diffMs > 0 ? diffMs / (1000 * 60 * 60) : 0;

    for (const item of items) {
      // Transition order item status
      await tx.rentalOrderItem.update({
        where: { id: item.id },
        data: { itemStatus: 'RETURNED' }
      });

      // Restore physical item status back to AVAILABLE
      await tx.inventoryItem.update({
        where: { id: item.inventoryItemId },
        data: { status: 'AVAILABLE' }
      });

      // Calculate Late Return Penalty if overdue
      if (overdueHours > 0) {
        // Find Late Fee Rule for category
        const categoryId = item.productVariant.product.categoryId;
        const rule = await tx.lateFeeRule.findFirst({
          where: { categoryId, isActive: true }
        });

        const gracePeriod = rule ? rule.gracePeriodHours : 0;

        if (overdueHours > gracePeriod) {
          let itemPenalty = 0;
          const rateValue = rule ? Number(rule.rateValue) : 150.00; // default 150/hr per guidelines/mockups
          const rateType = rule ? rule.rateType : 'FIXED_PER_HOUR';

          if (rateType === 'FIXED_PER_HOUR') {
            itemPenalty = Math.ceil(overdueHours) * rateValue;
          } else if (rateType === 'FIXED_PER_DAY') {
            itemPenalty = Math.ceil(overdueHours / 24) * rateValue;
          } else if (rateType === 'PERCENTAGE_PER_DAY') {
            const unitPrice = Number(item.unitPrice);
            itemPenalty = Math.ceil(overdueHours / 24) * (rateValue / 100) * unitPrice;
          }

          if (itemPenalty > 0) {
            totalPenalty += itemPenalty;
            
            // Create Penalty audit record
            await tx.penalty.create({
              data: {
                rentalOrderId: task.rentalOrderId,
                rentalOrderItemId: item.id,
                penaltyType: 'LATE_FEE',
                amount: itemPenalty,
                reason: `Item return overdue by ${overdueHours.toFixed(1)} hours.`,
                status: 'CHARGED',
                createdBy: userId
              }
            });
          }
        }
      }
    }

    // 3. Deduct Penalties from Security Deposit
    const deposit = await tx.securityDeposit.findFirst({
      where: { rentalOrderId: task.rentalOrderId, status: 'HELD' }
    });

    if (deposit) {
      const depositAmount = Number(deposit.amount);
      let newDepositStatus = 'REFUNDED';
      let refundAmount = depositAmount - totalPenalty;

      if (refundAmount <= 0) {
        refundAmount = 0;
        newDepositStatus = 'FORFEITED';
      } else if (totalPenalty > 0) {
        newDepositStatus = 'PARTIALLY_REFUNDED';
      }

      // Update Security Deposit Status
      await tx.securityDeposit.update({
        where: { id: deposit.id },
        data: {
          status: newDepositStatus,
          updatedBy: userId
        }
      });

      // Create Refund log entry
      await tx.refund.create({
        data: {
          securityDepositId: deposit.id,
          rentalOrderId: task.rentalOrderId,
          amount: refundAmount,
          reason: totalPenalty > 0 ? `Refund after late fee penalty deduction of ₹${totalPenalty.toLocaleString('en-IN')}` : 'Full return refund',
          status: refundAmount > 0 ? 'PROCESSED' : 'REJECTED',
          processedAt: completedAt,
          createdBy: userId
        }
      });
    }

    // 4. Check if all items for the order are returned to update order status to COMPLETED / RETURNED
    const activeItemsCount = await tx.rentalOrderItem.count({
      where: {
        rentalOrderId: task.rentalOrderId,
        itemStatus: { not: 'RETURNED' }
      }
    });

    if (activeItemsCount === 0) {
      await tx.rentalOrder.update({
        where: { id: task.rentalOrderId },
        data: {
          status: 'RETURNED', // order return phase complete
          updatedBy: userId
        }
      });
    }

    return updatedTask;
  });
};
