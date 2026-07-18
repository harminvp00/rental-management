import * as variantsRepo from './productVariants.repository.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError, ConflictError } from '../../common/errors/AppError.js';

export const listVariantsByProduct = async (productId) => {
  const productExists = await prisma.product.findFirst({
    where: { id: productId, isDeleted: false }
  });
  if (!productExists) {
    throw new NotFoundError('Product not found');
  }

  return await variantsRepo.findManyByProductId(productId);
};

export const getVariantById = async (id) => {
  const variant = await variantsRepo.findById(id);
  if (!variant) {
    throw new NotFoundError('Product variant not found');
  }
  return variant;
};

export const addVariant = async (productId, data, creatorId) => {
  const productExists = await prisma.product.findFirst({
    where: { id: productId, isDeleted: false }
  });
  if (!productExists) {
    throw new NotFoundError('Product not found');
  }

  const skuExists = await variantsRepo.findBySku(data.sku);
  if (skuExists) {
    throw new ConflictError(`SKU '${data.sku}' is already registered in the system`);
  }

  return await variantsRepo.create(productId, { ...data, createdBy: creatorId });
};

export const updateVariant = async (id, data, updaterId) => {
  const variant = await variantsRepo.findById(id);
  if (!variant) {
    throw new NotFoundError('Product variant not found');
  }

  if (data.sku && data.sku !== variant.sku) {
    const skuExists = await variantsRepo.findBySku(data.sku);
    if (skuExists) {
      throw new ConflictError(`SKU '${data.sku}' is already registered in the system`);
    }
  }

  return await variantsRepo.update(id, { ...data, updatedBy: updaterId });
};

export const deleteVariant = async (id, deleterId) => {
  const variant = await variantsRepo.findById(id);
  if (!variant) {
    throw new NotFoundError('Product variant not found');
  }

  const otherVariants = await prisma.productVariant.count({
    where: { productId: variant.productId, isDeleted: false }
  });
  if (otherVariants <= 1) {
    throw new BadRequestError('Cannot delete the last variant of a product');
  }

  return await variantsRepo.softDelete(id, deleterId);
};

export const addVariantImage = async (variantId, file, isPrimary, sortOrder) => {
  const variant = await variantsRepo.findById(variantId);
  if (!variant) {
    throw new NotFoundError('Product variant not found');
  }

  if (!file) {
    throw new BadRequestError('No image file provided');
  }

  const imageUrl = `/uploads/${file.filename}`;
  const parsedIsPrimary = isPrimary === 'true' || isPrimary === true;
  const parsedSortOrder = parseInt(sortOrder, 10) || 0;

  return await variantsRepo.createImage(variantId, imageUrl, parsedIsPrimary, parsedSortOrder);
};
