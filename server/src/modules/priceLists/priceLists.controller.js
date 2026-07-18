import * as priceListsService from './priceLists.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const toPriceListItemDTO = (item) => {
  if (!item) return null;
  return {
    id: item.id,
    priceListId: item.priceListId,
    productVariantId: item.productVariantId,
    rentalPeriodId: item.rentalPeriodId,
    price: Number(item.price),
    rentalPeriod: item.rentalPeriod ? {
      id: item.rentalPeriod.id,
      code: item.rentalPeriod.code,
      name: item.rentalPeriod.name,
      durationHours: Number(item.rentalPeriod.durationHours)
    } : null
  };
};

export const toPriceListDTO = (priceList) => {
  if (!priceList) return null;
  return {
    id: priceList.id,
    name: priceList.name,
    isActive: priceList.isActive,
    validFrom: priceList.validFrom,
    validTo: priceList.validTo,
    createdAt: priceList.createdAt,
    updatedAt: priceList.updatedAt,
    createdBy: priceList.createdBy,
    updatedBy: priceList.updatedBy,
    items: priceList.items ? priceList.items.map(toPriceListItemDTO) : []
  };
};

export const getPriceLists = async (req, res, next) => {
  try {
    const lists = await priceListsService.listPriceLists();
    const mapped = lists.map(toPriceListDTO);
    return sendSuccess(res, 200, 'Price lists retrieved successfully', mapped);
  } catch (error) {
    return next(error);
  }
};

export const getPriceList = async (req, res, next) => {
  try {
    const list = await priceListsService.getPriceListDetails(req.params.id);
    return sendSuccess(res, 200, 'Price list retrieved successfully', toPriceListDTO(list));
  } catch (error) {
    return next(error);
  }
};

export const createPriceList = async (req, res, next) => {
  try {
    const creatorId = req.user.id;
    const list = await priceListsService.createPriceList(req.body, creatorId);
    return sendSuccess(res, 201, 'Price list created successfully', toPriceListDTO(list));
  } catch (error) {
    return next(error);
  }
};

export const updatePriceList = async (req, res, next) => {
  try {
    const updaterId = req.user.id;
    const list = await priceListsService.updatePriceList(req.params.id, req.body, updaterId);
    return sendSuccess(res, 200, 'Price list updated successfully', toPriceListDTO(list));
  } catch (error) {
    return next(error);
  }
};

export const deletePriceList = async (req, res, next) => {
  try {
    await priceListsService.deletePriceList(req.params.id);
    return sendSuccess(res, 200, 'Price list deleted successfully', null);
  } catch (error) {
    return next(error);
  }
};

export const getVariantPrice = async (req, res, next) => {
  try {
    const { variantId } = req.params;
    const { periodId } = req.query;
    const resolved = await priceListsService.resolvePrice(variantId, periodId);
    return sendSuccess(res, 200, 'Price resolved successfully', resolved);
  } catch (error) {
    return next(error);
  }
};
