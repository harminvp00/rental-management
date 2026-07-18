import { prisma } from '../../config/database.js';

export const findMany = async () => {
  return await prisma.quotation.findMany({
    include: {
      customer: true
    },
    orderBy: { createdAt: 'desc' }
  });
};

export const findById = async (id) => {
  return await prisma.quotation.findUnique({
    where: { id },
    include: {
      customer: true,
      items: {
        include: {
          productVariant: {
            include: {
              product: true
            }
          },
          rentalPeriod: true
        }
      }
    }
  });
};

export const generateQuotationNumber = async () => {
  const count = await prisma.quotation.count();
  const indexStr = String(count + 1).padStart(5, '0');
  return `QT-2026-${indexStr}`;
};

export const create = async (data, itemsData) => {
  const quotationNumber = await generateQuotationNumber();
  
  // Calculate total values
  let subtotal = 0;
  itemsData.forEach(item => {
    subtotal += Number(item.unitPrice) * (item.quantity || 1);
  });

  return await prisma.quotation.create({
    data: {
      customerId: data.customerId,
      quotationNumber,
      status: data.status || 'DRAFT',
      validUntil: data.validUntil ? new Date(data.validUntil) : null,
      subtotalAmount: subtotal,
      totalAmount: subtotal, // Assuming simple subtotal = total without taxes for now
      createdBy: data.createdBy,
      items: {
        create: itemsData.map(item => ({
          productVariantId: item.productVariantId,
          rentalPeriodId: item.rentalPeriodId,
          quantity: item.quantity || 1,
          unitPrice: item.unitPrice,
          startDate: item.startDate ? new Date(item.startDate) : null,
          endDate: item.endDate ? new Date(item.endDate) : null
        }))
      }
    },
    include: {
      customer: true,
      items: {
        include: {
          productVariant: {
            include: {
              product: true
            }
          },
          rentalPeriod: true
        }
      }
    }
  });
};

export const update = async (id, data, itemsData) => {
  // If editing items, clear old ones first to prevent dangling items
  if (itemsData) {
    await prisma.quotationItem.deleteMany({ where: { quotationId: id } });
    
    let subtotal = 0;
    itemsData.forEach(item => {
      subtotal += Number(item.unitPrice) * (item.quantity || 1);
    });

    return await prisma.quotation.update({
      where: { id },
      data: {
        status: data.status,
        validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
        subtotalAmount: subtotal,
        totalAmount: subtotal,
        updatedBy: data.updatedBy,
        items: {
          create: itemsData.map(item => ({
            productVariantId: item.productVariantId,
            rentalPeriodId: item.rentalPeriodId,
            quantity: item.quantity || 1,
            unitPrice: item.unitPrice,
            startDate: item.startDate ? new Date(item.startDate) : null,
            endDate: item.endDate ? new Date(item.endDate) : null
          }))
        }
      },
      include: {
        customer: true,
        items: {
          include: {
            productVariant: {
              include: {
                product: true
              }
            },
            rentalPeriod: true
          }
        }
      }
    });
  }

  return await prisma.quotation.update({
    where: { id },
    data: {
      status: data.status,
      validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
      updatedBy: data.updatedBy
    },
    include: {
      customer: true,
      items: {
        include: {
          productVariant: {
            include: {
              product: true
            }
          },
          rentalPeriod: true
        }
      }
    }
  });
};

export const deleteQuotation = async (id) => {
  return await prisma.quotation.delete({
    where: { id }
  });
};
