import * as damageReportsRepo from './damageReports.repository.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError } from '../../common/errors/AppError.js';

export const listDamageReports = async (filters = {}) => {
  return await damageReportsRepo.findMany(filters);
};

export const getDamageReportById = async (id) => {
  const report = await damageReportsRepo.findById(id);
  if (!report) {
    throw new NotFoundError('Damage report not found');
  }
  return report;
};

export const createDamageReport = async (data, userId) => {
  const { rentalOrderItemId, severity, description } = data;

  // 1. Verify rental order item exists
  const orderItem = await prisma.rentalOrderItem.findUnique({
    where: { id: rentalOrderItemId }
  });

  if (!orderItem) {
    throw new NotFoundError('Rental order item not found');
  }

  return await prisma.$transaction(async (tx) => {
    // 2. Create Damage Report
    const report = await tx.damageReport.create({
      data: {
        rentalOrderItemId,
        inventoryItemId: orderItem.inventoryItemId,
        reportedBy: userId,
        severity,
        description,
        status: 'REPORTED',
        createdBy: userId
      }
    });

    // 3. Update physical inventory item condition and status
    await tx.inventoryItem.update({
      where: { id: orderItem.inventoryItemId },
      data: {
        status: 'DAMAGED',
        condition: 'DAMAGED'
      }
    });

    // 4. Update Rental Order Item status to DAMAGED
    await tx.rentalOrderItem.update({
      where: { id: rentalOrderItemId },
      data: { itemStatus: 'DAMAGED' }
    });

    // 5. Determine penalty based on severity
    let penaltyAmount = 0;
    if (severity === 'MINOR') penaltyAmount = 250;
    else if (severity === 'MODERATE') penaltyAmount = 500;
    else if (severity === 'SEVERE') penaltyAmount = 1000;
    else if (severity === 'TOTAL_LOSS') penaltyAmount = 2000;

    if (penaltyAmount > 0) {
      // Create Penalty record
      await tx.penalty.create({
        data: {
          rentalOrderId: orderItem.rentalOrderId,
          rentalOrderItemId: orderItem.id,
          penaltyType: 'DAMAGE',
          amount: penaltyAmount,
          reason: `Equipment returned in ${severity.toLowerCase()} condition: ${description}`,
          status: 'CHARGED',
          createdBy: userId
        }
      });

      // Deduct from Security Deposit if exists
      const deposit = await tx.securityDeposit.findFirst({
        where: { rentalOrderId: orderItem.rentalOrderId, status: 'HELD' }
      });

      if (deposit) {
        const depositAmount = Number(deposit.amount);
        let newDepositStatus = 'REFUNDED';
        let refundAmount = depositAmount - penaltyAmount;

        if (refundAmount <= 0) {
          refundAmount = 0;
          newDepositStatus = 'FORFEITED';
        } else {
          newDepositStatus = 'PARTIALLY_REFUNDED';
        }

        await tx.securityDeposit.update({
          where: { id: deposit.id },
          data: { status: newDepositStatus, updatedBy: userId }
        });

        await tx.refund.create({
          data: {
            securityDepositId: deposit.id,
            rentalOrderId: orderItem.rentalOrderId,
            amount: refundAmount,
            reason: `Refund after damage penalty deduction of ₹${penaltyAmount.toLocaleString('en-IN')}`,
            status: refundAmount > 0 ? 'PROCESSED' : 'REJECTED',
            processedAt: new Date(),
            createdBy: userId
          }
        });
      }
    }

    return report;
  });
};
