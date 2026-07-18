import * as inventoryService from './inventory.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const toInventoryItemDTO = (item) => {
  if (!item) return null;
  return {
    id: item.id,
    productVariantId: item.productVariantId,
    assetCode: item.assetCode,
    status: item.status,
    condition: item.condition,
    location: item.location,
    version: item.version,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    productVariant: item.productVariant ? {
      id: item.productVariant.id,
      sku: item.productVariant.sku,
      color: item.productVariant.color,
      size: item.productVariant.size,
      product: item.productVariant.product ? {
        id: item.productVariant.product.id,
        name: item.productVariant.product.name
      } : null
    } : null
  };
};

export const listInventory = async (req, res, next) => {
  try {
    const { status, variantId } = req.query;
    const items = await inventoryService.listInventory({ status, variantId });
    const mapped = items.map(toInventoryItemDTO);
    return sendSuccess(res, 200, 'Inventory items retrieved successfully', mapped);
  } catch (error) {
    return next(error);
  }
};

export const getInventoryItem = async (req, res, next) => {
  try {
    const item = await inventoryService.getInventoryItemDetails(req.params.id);
    return sendSuccess(res, 200, 'Inventory item retrieved successfully', toInventoryItemDTO(item));
  } catch (error) {
    return next(error);
  }
};

export const createInventoryItem = async (req, res, next) => {
  try {
    const creatorId = req.user.id;
    const item = await inventoryService.createInventoryItem(req.body, creatorId);
    return sendSuccess(res, 201, 'Inventory item registered successfully', toInventoryItemDTO(item));
  } catch (error) {
    return next(error);
  }
};

export const updateInventoryItem = async (req, res, next) => {
  try {
    const updaterId = req.user.id;
    const { version, ...rest } = req.body;
    const item = await inventoryService.updateInventoryItem(req.params.id, version, rest, updaterId);
    return sendSuccess(res, 200, 'Inventory item updated successfully', toInventoryItemDTO(item));
  } catch (error) {
    return next(error);
  }
};

export const deleteInventoryItem = async (req, res, next) => {
  try {
    const deleterId = req.user.id;
    await inventoryService.deleteInventoryItem(req.params.id, deleterId);
    return sendSuccess(res, 200, 'Inventory item deleted successfully', null);
  } catch (error) {
    return next(error);
  }
};
