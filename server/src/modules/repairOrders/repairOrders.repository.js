import { prisma } from '../../config/database.js';

export const findMany = async (filters = {}) => {
  const where = {};
  if (filters.status) {
    where.status = filters.status;
  }

  return await prisma.repairOrder.findMany({
    where,
    include: {
      damageReport: {
        include: {
          rentalOrderItem: {
            include: {
              productVariant: {
                include: {
                  product: true
                }
              }
            }
          }
        }
      },
      inventoryItem: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

export const findById = async (id) => {
  return await prisma.repairOrder.findUnique({
    where: { id },
    include: {
      damageReport: true,
      inventoryItem: true
    }
  });
};

export const create = async (data) => {
  return await prisma.repairOrder.create({
    data
  });
};

export const update = async (id, data) => {
  return await prisma.repairOrder.update({
    where: { id },
    data
  });
};
