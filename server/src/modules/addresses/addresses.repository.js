import { prisma } from '../../config/database.js';

export const findByUserId = async (userId) => {
  return await prisma.address.findMany({
    where: { userId, isDeleted: false },
    orderBy: { createdAt: 'desc' }
  });
};

export const findByIdAndUserId = async (id, userId) => {
  return await prisma.address.findFirst({
    where: { id, userId, isDeleted: false }
  });
};

export const createAddress = async (userId, data) => {
  if (data.isDefault) {
    await prisma.address.updateMany({
      where: { userId, isDeleted: false },
      data: { isDefault: false }
    });
  }

  return await prisma.address.create({
    data: {
      userId,
      addressType: data.addressType || 'SHIPPING',
      line1: data.line1,
      line2: data.line2 || null,
      city: data.city,
      state: data.state,
      country: data.country,
      postalCode: data.postalCode,
      isDefault: data.isDefault || false,
      createdBy: userId
    }
  });
};

export const updateAddress = async (id, userId, data) => {
  if (data.isDefault) {
    await prisma.address.updateMany({
      where: { userId, isDeleted: false },
      data: { isDefault: false }
    });
  }

  return await prisma.address.update({
    where: { id },
    data: {
      addressType: data.addressType,
      line1: data.line1,
      line2: data.line2,
      city: data.city,
      state: data.state,
      country: data.country,
      postalCode: data.postalCode,
      isDefault: data.isDefault,
      updatedBy: userId
    }
  });
};

export const softDeleteAddress = async (id, userId) => {
  return await prisma.address.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedBy: userId
    }
  });
};
