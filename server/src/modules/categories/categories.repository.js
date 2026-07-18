import { prisma } from '../../config/database.js';

export const findManyActive = async () => {
  return await prisma.category.findMany({
    where: { isDeleted: false },
    orderBy: { name: 'asc' }
  });
};

export const findById = async (id) => {
  return await prisma.category.findFirst({
    where: { id, isDeleted: false }
  });
};

export const findBySlug = async (slug) => {
  return await prisma.category.findFirst({
    where: { slug, isDeleted: false }
  });
};

export const create = async (data) => {
  return await prisma.category.create({
    data
  });
};

export const update = async (id, data) => {
  return await prisma.category.update({
    where: { id },
    data
  });
};

export const softDelete = async (id, deletedBy) => {
  return await prisma.category.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedBy
    }
  });
};
