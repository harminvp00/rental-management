import { prisma } from '../../config/database.js';

export const findMany = async (filters = {}) => {
  const where = {};
  if (filters.status) {
    where.status = filters.status;
  }
  if (filters.assignedEmployeeId) {
    where.assignedEmployeeId = filters.assignedEmployeeId;
  }

  return await prisma.pickupTask.findMany({
    where,
    include: {
      rentalOrder: {
        include: {
          customer: {
            select: { id: true, fullName: true, email: true, phone: true }
          },
          items: {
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
      assignedEmployee: {
        select: { id: true, fullName: true }
      }
    },
    orderBy: {
      scheduledAt: 'asc'
    }
  });
};

export const findById = async (id) => {
  return await prisma.pickupTask.findUnique({
    where: { id },
    include: {
      rentalOrder: {
        include: {
          customer: {
            select: { id: true, fullName: true, email: true, phone: true }
          },
          items: {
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
      assignedEmployee: {
        select: { id: true, fullName: true }
      }
    }
  });
};

export const update = async (id, data) => {
  return await prisma.pickupTask.update({
    where: { id },
    data
  });
};

export const create = async (data) => {
  return await prisma.pickupTask.create({
    data
  });
};
