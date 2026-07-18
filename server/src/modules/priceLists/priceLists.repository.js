import { prisma } from '../../config/database.js';

export const findMany = async () => {
  return await prisma.priceList.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      items: {
        include: {
          rentalPeriod: true
        }
      }
    }
  });
};

export const findById = async (id) => {
  return await prisma.priceList.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          rentalPeriod: true
        }
      }
    }
  });
};

export const create = async ({ name, isActive, validFrom, validTo, createdBy, items }) => {
  return await prisma.priceList.create({
    data: {
      name,
      isActive: isActive !== undefined ? isActive : true,
      validFrom: new Date(validFrom),
      validTo: validTo ? new Date(validTo) : null,
      createdBy,
      items: {
        create: items.map(item => ({
          productVariantId: item.productVariantId,
          rentalPeriodId: item.rentalPeriodId,
          price: item.price
        }))
      }
    },
    include: {
      items: {
        include: {
          rentalPeriod: true
        }
      }
    }
  });
};

export const update = async (id, { name, isActive, validFrom, validTo, updatedBy, items }) => {
  return await prisma.$transaction(async (tx) => {
    // If items are provided, replace them completely
    if (items) {
      await tx.priceListItem.deleteMany({
        where: { priceListId: id }
      });
    }

    const updatePayload = {
      updatedBy
    };
    if (name !== undefined) updatePayload.name = name;
    if (isActive !== undefined) updatePayload.isActive = isActive;
    if (validFrom !== undefined) updatePayload.validFrom = new Date(validFrom);
    if (validTo !== undefined) {
      updatePayload.validTo = validTo ? new Date(validTo) : null;
    }

    if (items) {
      updatePayload.items = {
        create: items.map(item => ({
          productVariantId: item.productVariantId,
          rentalPeriodId: item.rentalPeriodId,
          price: item.price
        }))
      };
    }

    return await tx.priceList.update({
      where: { id },
      data: updatePayload,
      include: {
        items: {
          include: {
            rentalPeriod: true
          }
        }
      }
    });
  });
};

export const remove = async (id) => {
  return await prisma.priceList.delete({
    where: { id }
  });
};

export const resolveActivePrice = async (variantId, periodId) => {
  const currentDate = new Date();
  
  return await prisma.priceListItem.findFirst({
    where: {
      productVariantId: variantId,
      rentalPeriodId: periodId,
      priceList: {
        isActive: true,
        validFrom: { lte: currentDate },
        OR: [
          { validTo: null },
          { validTo: { gte: currentDate } }
        ]
      }
    },
    include: {
      rentalPeriod: true
    },
    orderBy: {
      priceList: {
        createdAt: 'desc'
      }
    }
  });
};
