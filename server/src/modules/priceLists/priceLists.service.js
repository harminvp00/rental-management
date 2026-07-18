import * as priceListsRepo from './priceLists.repository.js';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError.js';
import { prisma } from '../../config/database.js';

export const validatePriceListDates = (validFrom, validTo) => {
  if (validFrom && validTo) {
    if (new Date(validTo) < new Date(validFrom)) {
      throw new BadRequestError('validTo date cannot be earlier than validFrom date');
    }
  }
};

export const listPriceLists = async () => {
  return await priceListsRepo.findMany();
};

export const getPriceListDetails = async (id) => {
  const priceList = await priceListsRepo.findById(id);
  if (!priceList) {
    throw new NotFoundError('Price list not found');
  }
  return priceList;
};

export const createPriceList = async (data, creatorId) => {
  validatePriceListDates(data.validFrom, data.validTo);
  
  // Optional: Verify that variants and rental periods exist
  if (data.items && data.items.length > 0) {
    const variantIds = data.items.map(i => i.productVariantId);
    const periodIds = data.items.map(i => i.rentalPeriodId);

    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } }
    });
    if (variants.length !== [...new Set(variantIds)].length) {
      throw new BadRequestError('One or more product variant IDs are invalid');
    }

    const periods = await prisma.rentalPeriod.findMany({
      where: { id: { in: periodIds } }
    });
    if (periods.length !== [...new Set(periodIds)].length) {
      throw new BadRequestError('One or more rental period IDs are invalid');
    }
  }

  return await priceListsRepo.create({
    ...data,
    createdBy: creatorId
  });
};

export const updatePriceList = async (id, data, updaterId) => {
  const existing = await priceListsRepo.findById(id);
  if (!existing) {
    throw new NotFoundError('Price list not found');
  }

  const validFrom = data.validFrom !== undefined ? data.validFrom : existing.validFrom;
  const validTo = data.validTo !== undefined ? data.validTo : existing.validTo;
  validatePriceListDates(validFrom, validTo);

  // Optional: Verify that variants and rental periods exist
  if (data.items && data.items.length > 0) {
    const variantIds = data.items.map(i => i.productVariantId);
    const periodIds = data.items.map(i => i.rentalPeriodId);

    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } }
    });
    if (variants.length !== [...new Set(variantIds)].length) {
      throw new BadRequestError('One or more product variant IDs are invalid');
    }

    const periods = await prisma.rentalPeriod.findMany({
      where: { id: { in: periodIds } }
    });
    if (periods.length !== [...new Set(periodIds)].length) {
      throw new BadRequestError('One or more rental period IDs are invalid');
    }
  }

  return await priceListsRepo.update(id, {
    ...data,
    updatedBy: updaterId
  });
};

export const deletePriceList = async (id) => {
  const existing = await priceListsRepo.findById(id);
  if (!existing) {
    throw new NotFoundError('Price list not found');
  }
  return await priceListsRepo.remove(id);
};

export const resolvePrice = async (variantId, periodId) => {
  // Check if product variant exists
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId }
  });
  if (!variant) {
    throw new NotFoundError('Product variant not found');
  }

  // Check if rental period exists
  const period = await prisma.rentalPeriod.findUnique({
    where: { id: periodId }
  });
  if (!period) {
    throw new NotFoundError('Rental period not found');
  }

  const priceItem = await priceListsRepo.resolveActivePrice(variantId, periodId);
  if (!priceItem) {
    throw new NotFoundError('Active price not found for the given variant and period');
  }

  return {
    productVariantId: priceItem.productVariantId,
    rentalPeriodCode: priceItem.rentalPeriod.code,
    durationHours: Number(priceItem.rentalPeriod.durationHours),
    price: Number(priceItem.price)
  };
};
