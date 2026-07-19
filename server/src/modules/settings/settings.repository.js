import { prisma } from '../../config/database.js';

export const findMany = async () => {
  return await prisma.setting.findMany({
    orderBy: { key: 'asc' }
  });
};

export const findByKey = async (key) => {
  return await prisma.setting.findUnique({
    where: { key }
  });
};

export const update = async (key, value, userId) => {
  return await prisma.setting.upsert({
    where: { key },
    update: {
      value,
      updatedBy: userId
    },
    create: {
      key,
      value,
      module: 'SYSTEM',
      createdBy: userId
    }
  });
};
