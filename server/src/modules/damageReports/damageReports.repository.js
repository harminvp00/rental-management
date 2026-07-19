import { prisma } from '../../config/database.js';

export const findMany = async (filters = {}) => {
  const where = {};
  if (filters.status) {
    where.status = filters.status;
  }
  if (filters.severity) {
    where.severity = filters.severity;
  }

  return await prisma.damageReport.findMany({
    where,
    include: {
      rentalOrderItem: {
        include: {
          rentalOrder: {
            include: {
              customer: {
                select: { id: true, fullName: true, email: true }
              }
            }
          },
          productVariant: {
            include: {
              product: true
            }
          }
        }
      },
      inventoryItem: true,
      reporterUser: {
        select: { id: true, fullName: true }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

export const findById = async (id) => {
  return await prisma.damageReport.findUnique({
    where: { id },
    include: {
      rentalOrderItem: {
        include: {
          rentalOrder: {
            include: {
              customer: {
                select: { id: true, fullName: true, email: true }
              }
            }
          },
          productVariant: {
            include: {
              product: true
            }
          }
        }
      },
      inventoryItem: true,
      reporterUser: {
        select: { id: true, fullName: true }
      },
      repairOrders: true
    }
  });
};

export const create = async (data) => {
  return await prisma.damageReport.create({
    data
  });
};

export const update = async (id, data) => {
  return await prisma.damageReport.update({
    where: { id },
    data
  });
};
