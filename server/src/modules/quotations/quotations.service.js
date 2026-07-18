import * as quotationsRepo from './quotations.repository.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError, ConflictError } from '../../common/errors/AppError.js';

export const listQuotations = async () => {
  return await quotationsRepo.findMany();
};

export const getQuotationDetails = async (id) => {
  const quote = await quotationsRepo.findById(id);
  if (!quote) {
    throw new NotFoundError('Quotation not found');
  }
  return quote;
};

export const createQuotation = async (data, creatorId) => {
  // Verify customer exists
  const customer = await prisma.user.findFirst({
    where: { id: data.customerId, role: 'CUSTOMER', isActive: true }
  });
  if (!customer) {
    throw new BadRequestError('Target customer account is invalid or inactive');
  }

  return await quotationsRepo.create(
    {
      customerId: data.customerId,
      validUntil: data.validUntil,
      status: data.status || 'DRAFT',
      createdBy: creatorId
    },
    data.items
  );
};

export const updateQuotation = async (id, data, updaterId) => {
  const existing = await quotationsRepo.findById(id);
  if (!existing) {
    throw new NotFoundError('Quotation not found');
  }

  return await quotationsRepo.update(
    id,
    {
      status: data.status,
      validUntil: data.validUntil,
      updatedBy: updaterId
    },
    data.items
  );
};

export const deleteQuotation = async (id) => {
  const existing = await quotationsRepo.findById(id);
  if (!existing) {
    throw new NotFoundError('Quotation not found');
  }
  return await quotationsRepo.deleteQuotation(id);
};

export const convertQuotationToOrder = async (id, employeeId) => {
  const quote = await getQuotationDetails(id);

  if (quote.status === 'EXPIRED' || quote.status === 'REJECTED') {
    throw new BadRequestError(`Cannot convert quotation in ${quote.status} status to an order`);
  }

  // Calculate order bounds based on quotation item dates
  let minStart = new Date();
  let maxEnd = new Date(Date.now() + 24 * 60 * 60 * 1000); // 1 day default

  if (quote.items.length > 0) {
    const dates = quote.items
      .filter(item => item.startDate && item.endDate)
      .map(item => ({ start: new Date(item.startDate), end: new Date(item.endDate) }));
    if (dates.length > 0) {
      minStart = new Date(Math.min(...dates.map(d => d.start.getTime())));
      maxEnd = new Date(Math.max(...dates.map(d => d.end.getTime())));
    }
  }

  // 1. Generate Order Number
  const count = await prisma.rentalOrder.count();
  const orderNumber = `ORD-2026-${String(count + 1).padStart(5, '0')}`;

  // 2. Perform Transaction to Reserve Assets & Create Rental Order
  return await prisma.$transaction(async (tx) => {
    // 2a. Create the Order base
    const order = await tx.rentalOrder.create({
      data: {
        orderNumber,
        customerId: quote.customerId,
        createdByEmployeeId: employeeId,
        quotationId: quote.id,
        status: 'PENDING_PAYMENT',
        startDate: minStart,
        endDate: maxEnd,
        subtotalAmount: quote.subtotalAmount,
        depositAmount: 500, // standard flat deposit for now
        totalAmount: Number(quote.totalAmount) + 500,
        createdBy: employeeId
      }
    });

    // 2b. Map Quotation items, allocate inventory via SQL function, and insert order items
    for (const qItem of quote.items) {
      const start = qItem.startDate || minStart;
      const end = qItem.endDate || maxEnd;

      for (let i = 0; i < qItem.quantity; i++) {
        // Reserve an available barcode unit using the safe SQL procedure
        const reserveRes = await tx.$queryRaw`
          SELECT fn_reserve_inventory_item(
            ${quote.customerId}::uuid,
            ${qItem.productVariantId}::uuid,
            ${new Date(start)}::timestamptz,
            ${new Date(end)}::timestamptz
          ) as id;
        `;
        const resId = reserveRes[0]?.id;
        if (!resId) {
          throw new ConflictError(`No physical assets available in inventory for variant SKU: ${qItem.productVariant.sku}`);
        }

        // Fetch locked reservation to retrieve inventory item
        const reservation = await tx.reservation.findUnique({
          where: { id: resId }
        });

        // Insert Order Item
        await tx.rentalOrderItem.create({
          data: {
            rentalOrderId: order.id,
            inventoryItemId: reservation.inventoryItemId,
            productVariantId: qItem.productVariantId,
            rentalPeriodId: qItem.rentalPeriodId,
            unitPrice: qItem.unitPrice,
            startDate: new Date(start),
            endDate: new Date(end),
            itemStatus: 'RESERVED'
          }
        });

        // Set reservation to CONVERTED
        await tx.reservation.update({
          where: { id: resId },
          data: { status: 'CONVERTED' }
        });

        // Update inventory item from RESERVED to RENTED status
        await tx.inventoryItem.update({
          where: { id: reservation.inventoryItemId },
          data: {
            status: 'RENTED',
            currentReservationId: null
          }
        });
      }
    }

    // 2c. Update Quotation Status to ACCEPTED
    await tx.quotation.update({
      where: { id: quote.id },
      data: { status: 'ACCEPTED', updatedBy: employeeId }
    });

    return order;
  });
};
