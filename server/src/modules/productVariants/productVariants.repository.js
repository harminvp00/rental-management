import { prisma } from '../../config/database.js';

export const findManyByProductId = async (productId) => {
  return await prisma.productVariant.findMany({
    where: { productId, isDeleted: false },
    include: { images: true }
  });
};

export const findById = async (id) => {
  return await prisma.productVariant.findFirst({
    where: { id, isDeleted: false },
    include: { images: true }
  });
};

export const findBySku = async (sku) => {
  return await prisma.productVariant.findFirst({
    where: { sku, isDeleted: false },
    include: { images: true }
  });
};

export const create = async (productId, data) => {
  return await prisma.productVariant.create({
    data: {
      productId,
      sku: data.sku,
      brand: data.brand || null,
      manufacturer: data.manufacturer || null,
      color: data.color || null,
      size: data.size || null,
      isActive: true,
      createdBy: data.createdBy
    },
    include: { images: true }
  });
};

export const update = async (id, data) => {
  return await prisma.productVariant.update({
    where: { id },
    data,
    include: { images: true }
  });
};

export const softDelete = async (id, deletedBy) => {
  return await prisma.productVariant.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedBy
    }
  });
};

export const createImage = async (variantId, imageUrl, isPrimary, sortOrder) => {
  if (isPrimary) {
    await prisma.productImage.updateMany({
      where: { productVariantId: variantId, isPrimary: true },
      data: { isPrimary: false }
    });
  }

  return await prisma.productImage.create({
    data: {
      productVariantId: variantId,
      imageUrl,
      isPrimary,
      sortOrder
    }
  });
};
