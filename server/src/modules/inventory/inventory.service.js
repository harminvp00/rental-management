import * as inventoryRepo from './inventory.repository.js';
import { NotFoundError, BadRequestError, ConflictError } from '../../common/errors/AppError.js';
import { prisma } from '../../config/database.js';

export const generateAssetBarcode = async (productVariantId) => {
  const variant = await prisma.productVariant.findUnique({
    where: { id: productVariantId }
  });
  if (!variant) {
    throw new NotFoundError('Product variant not found');
  }

  const skuPrefix = variant.sku.replace(/[^A-Z0-9]/ig, '').toUpperCase().substring(0, 8);
  
  let assetCode;
  let isUnique = false;
  let attempts = 0;
  
  while (!isUnique && attempts < 10) {
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
    assetCode = `AST-${skuPrefix}-${randomStr}`;
    const existing = await prisma.inventoryItem.findFirst({
      where: { assetCode }
    });
    if (!existing) {
      isUnique = true;
    }
    attempts++;
  }
  
  if (!isUnique) {
    throw new Error('Failed to generate a unique asset barcode');
  }
  
  return assetCode;
};

export const listInventory = async (filters) => {
  return await inventoryRepo.findMany(filters);
};

export const getInventoryItemDetails = async (id) => {
  const item = await inventoryRepo.findById(id);
  if (!item) {
    throw new NotFoundError('Inventory item not found');
  }
  return item;
};

export const createInventoryItem = async (data, creatorId) => {
  // Verify variant exists
  const variant = await prisma.productVariant.findUnique({
    where: { id: data.productVariantId }
  });
  if (!variant) {
    throw new NotFoundError('Product variant not found');
  }

  const assetCode = await generateAssetBarcode(data.productVariantId);

  return await inventoryRepo.create({
    productVariantId: data.productVariantId,
    assetCode,
    status: data.status || 'AVAILABLE',
    condition: data.condition || 'NEW',
    location: data.location || null,
    createdBy: creatorId
  });
};

export const updateInventoryItem = async (id, version, data, updaterId) => {
  const existing = await inventoryRepo.findById(id);
  if (!existing) {
    throw new NotFoundError('Inventory item not found');
  }

  const updateData = {
    updatedBy: updaterId
  };
  if (data.status !== undefined) updateData.status = data.status;
  if (data.condition !== undefined) updateData.condition = data.condition;
  if (data.location !== undefined) updateData.location = data.location;

  try {
    const count = await inventoryRepo.updateWithLock(id, version, updateData);
    if (count === 0) {
      throw new ConflictError('Optimistic locking conflict: The inventory item was modified by another request. Please reload and try again.');
    }
    
    // Return updated record
    return await inventoryRepo.findById(id);
  } catch (error) {
    // Map database triggers raised exceptions to user-friendly messages
    if (error.message && error.message.includes('Illegal inventory status transition')) {
      const match = error.message.match(/Illegal inventory status transition [A-Z_]+ -> [A-Z_]+/);
      const msg = match ? match[0] : 'Illegal inventory status transition';
      throw new BadRequestError(msg);
    }
    if (error.message && error.message.includes('is RETIRED and cannot change status')) {
      throw new BadRequestError('Inventory item is RETIRED and cannot change status');
    }
    throw error;
  }
};

export const deleteInventoryItem = async (id, deleterId) => {
  const existing = await inventoryRepo.findById(id);
  if (!existing) {
    throw new NotFoundError('Inventory item not found');
  }
  return await inventoryRepo.softDelete(id, deleterId);
};
