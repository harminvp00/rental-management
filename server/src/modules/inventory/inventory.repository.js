import { prisma } from '../../config/database.js';

export const findMany = async ({ status, variantId }) => {
  const where = { isDeleted: false };
  if (status) where.status = status;
  if (variantId) where.productVariantId = variantId;
  
  return await prisma.inventoryItem.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      productVariant: {
        include: {
          product: true
        }
      }
    }
  });
};

export const findById = async (id) => {
  return await prisma.inventoryItem.findFirst({
    where: { id, isDeleted: false },
    include: {
      productVariant: {
        include: {
          product: true
        }
      }
    }
  });
};

export const findByAssetCode = async (assetCode) => {
  return await prisma.inventoryItem.findFirst({
    where: { assetCode, isDeleted: false },
    include: {
      productVariant: {
        include: {
          product: true
        }
      }
    }
  });
};

export const create = async (data) => {
  return await prisma.inventoryItem.create({
    data,
    include: {
      productVariant: {
        include: {
          product: true
        }
      }
    }
  });
};

export const updateWithLock = async (id, currentVersion, data) => {
  const result = await prisma.inventoryItem.updateMany({
    where: {
      id,
      version: currentVersion,
      isDeleted: false
    },
    data
  });
  
  return result.count;
};

export const softDelete = async (id, deletedBy) => {
  return await prisma.inventoryItem.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedBy
    }
  });
};
