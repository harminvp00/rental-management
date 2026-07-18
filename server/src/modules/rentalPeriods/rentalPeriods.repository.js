import { prisma } from '../../config/database.js';

export const findManyActive = async () => {
  return await prisma.rentalPeriod.findMany({
    where: { isActive: true },
    orderBy: { durationHours: 'asc' }
  });
};

export const findById = async (id) => {
  return await prisma.rentalPeriod.findUnique({
    where: { id }
  });
};
