import { prisma } from '../../config/database.js';

export const findMany = async (filters = {}) => {
  const where = { isDeleted: false };
  if (filters.customerId) {
    where.customerId = filters.customerId;
  }
  if (filters.status) {
    where.status = filters.status;
  }

  return await prisma.rentalOrder.findMany({
    where,
    include: {
      customer: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true
        }
      },
      items: {
        include: {
          productVariant: {
            include: {
              product: true
            }
          },
          rentalPeriod: true
        }
      },
      pickupTasks: true,
      returnTasks: true,
      payments: true,
      securityDeposits: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

export const findById = async (id) => {
  return await prisma.rentalOrder.findFirst({
    where: { id, isDeleted: false },
    include: {
      customer: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true
        }
      },
      items: {
        include: {
          productVariant: {
            include: {
              product: true
            }
          },
          rentalPeriod: true,
          damageReports: true
        }
      },
      pickupTasks: {
        include: {
          assignedEmployee: {
            select: { id: true, fullName: true }
          }
        }
      },
      returnTasks: {
        include: {
          assignedEmployee: {
            select: { id: true, fullName: true }
          }
        }
      },
      payments: true,
      securityDeposits: {
        include: {
          refunds: true
        }
      },
      orderCharges: {
        include: {
          chargeMaster: true
        }
      },
      penalties: true
    }
  });
};

export const update = async (id, data) => {
  return await prisma.rentalOrder.update({
    where: { id },
    data
  });
};
