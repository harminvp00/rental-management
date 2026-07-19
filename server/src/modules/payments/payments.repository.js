import { prisma } from '../../config/database.js';

export const findManyPayments = async (filters = {}) => {
  const where = {};
  if (filters.rentalOrderId) {
    where.rentalOrderId = filters.rentalOrderId;
  }
  if (filters.status) {
    where.status = filters.status;
  }

  return await prisma.payment.findMany({
    where,
    include: {
      rentalOrder: {
        include: {
          customer: {
            select: { id: true, fullName: true, email: true }
          }
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

export const findManySecurityDeposits = async (filters = {}) => {
  const where = {};
  if (filters.rentalOrderId) {
    where.rentalOrderId = filters.rentalOrderId;
  }
  if (filters.status) {
    where.status = filters.status;
  }

  return await prisma.securityDeposit.findMany({
    where,
    include: {
      rentalOrder: {
        include: {
          customer: {
            select: { id: true, fullName: true, email: true }
          }
        }
      },
      refunds: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};
