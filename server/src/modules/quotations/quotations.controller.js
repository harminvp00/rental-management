import * as quotationsService from './quotations.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const toQuotationItemDTO = (item) => {
  return {
    id: item.id,
    productVariantId: item.productVariantId,
    rentalPeriodId: item.rentalPeriodId,
    quantity: item.quantity,
    unitPrice: Number(item.unitPrice),
    startDate: item.startDate,
    endDate: item.endDate,
    variantSku: item.productVariant?.sku,
    productName: item.productVariant?.product?.name,
    rentalPeriodCode: item.rentalPeriod?.code
  };
};

export const toQuotationDTO = (quote) => {
  if (!quote) return null;
  return {
    id: quote.id,
    quotationNumber: quote.quotationNumber,
    customerId: quote.customerId,
    customerName: quote.customer?.fullName,
    customerEmail: quote.customer?.email,
    status: quote.status,
    validUntil: quote.validUntil,
    subtotalAmount: Number(quote.subtotalAmount),
    totalAmount: Number(quote.totalAmount),
    createdAt: quote.createdAt,
    items: quote.items ? quote.items.map(toQuotationItemDTO) : []
  };
};

export const getQuotations = async (req, res, next) => {
  try {
    const list = await quotationsService.listQuotations();
    return sendSuccess(res, 200, 'Quotations list retrieved successfully', list.map(toQuotationDTO));
  } catch (error) {
    return next(error);
  }
};

export const getQuotation = async (req, res, next) => {
  try {
    const details = await quotationsService.getQuotationDetails(req.params.id);
    return sendSuccess(res, 200, 'Quotation details retrieved successfully', toQuotationDTO(details));
  } catch (error) {
    return next(error);
  }
};

export const createQuotation = async (req, res, next) => {
  try {
    const employeeId = req.user.id;
    const created = await quotationsService.createQuotation(req.body, employeeId);
    return sendSuccess(res, 201, 'Quotation draft created successfully', toQuotationDTO(created));
  } catch (error) {
    return next(error);
  }
};

export const updateQuotation = async (req, res, next) => {
  try {
    const employeeId = req.user.id;
    const updated = await quotationsService.updateQuotation(req.params.id, req.body, employeeId);
    return sendSuccess(res, 200, 'Quotation updated successfully', toQuotationDTO(updated));
  } catch (error) {
    return next(error);
  }
};

export const deleteQuotation = async (req, res, next) => {
  try {
    await quotationsService.deleteQuotation(req.params.id);
    return sendSuccess(res, 200, 'Quotation deleted successfully', null);
  } catch (error) {
    return next(error);
  }
};

export const convertQuotation = async (req, res, next) => {
  try {
    const employeeId = req.user.id;
    const order = await quotationsService.convertQuotationToOrder(req.params.id, employeeId);
    return sendSuccess(res, 200, 'Quotation converted to confirmed rental order successfully', order);
  } catch (error) {
    return next(error);
  }
};
