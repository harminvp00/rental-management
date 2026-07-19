import * as productsRepo from './products.repository.js';
import { makeUniqueSlug } from '../../common/utils/slug.js';
import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError, ConflictError } from '../../common/errors/AppError.js';

export const listProducts = async ({ page, limit, search, categoryId, sort }) => {
  if (categoryId) {
    const categoryExists = await prisma.category.findFirst({
      where: { id: categoryId, isDeleted: false }
    });
    if (!categoryExists) {
      throw new NotFoundError('Category not found');
    }
  }

  return await productsRepo.findManyAndCount({ page, limit, search, categoryId, sort });
};

export const getProductDetails = async (idOrSlug) => {
  let product;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);

  if (isUuid) {
    product = await productsRepo.findById(idOrSlug);
  } else {
    product = await productsRepo.findBySlug(idOrSlug);
  }

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  return product;
};

export const createProduct = async (data, creatorId) => {
  // 1. Verify Category exists
  const categoryExists = await prisma.category.findFirst({
    where: { id: data.categoryId, isDeleted: false }
  });
  if (!categoryExists) {
    throw new BadRequestError('Target category does not exist');
  }

  // 2. Check SKU uniqueness
  const skus = data.variants.map(v => v.sku);
  const duplicateSkusInPayload = skus.filter((sku, index) => skus.indexOf(sku) !== index);
  if (duplicateSkusInPayload.length > 0) {
    throw new BadRequestError(`Duplicate SKUs in creation payload: ${duplicateSkusInPayload.join(', ')}`);
  }

  const existingVariants = await prisma.productVariant.findMany({
    where: {
      sku: { in: skus },
      isDeleted: false
    }
  });
  if (existingVariants.length > 0) {
    const existingSkus = existingVariants.map(v => v.sku);
    throw new ConflictError(`The following SKUs are already registered in the system: ${existingSkus.join(', ')}`);
  }

  // 3. Generate SEO unique slug
  const slug = await makeUniqueSlug(data.name, 'product', prisma);

  // 4. Create Product, Variants, and Inventory Items in DB Transaction
  return await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        name: data.name,
        slug,
        description: data.description,
        categoryId: data.categoryId,
        isActive: data.isActive !== undefined ? data.isActive : true,
        createdBy: creatorId
      }
    });

    for (const v of data.variants) {
      const variant = await tx.productVariant.create({
        data: {
          productId: product.id,
          sku: v.sku,
          brand: v.brand || null,
          manufacturer: v.manufacturer || null,
          color: v.color || null,
          size: v.size || null,
          isActive: true,
          createdBy: creatorId
        }
      });

      // Spawn physical stock assets
      const qty = Number(v.quantity) || 0;
      for (let i = 0; i < qty; i++) {
        let suffix = 1;
        let code = `${v.sku}-${String(suffix).padStart(3, '0')}`;
        while (await tx.inventoryItem.findFirst({ where: { assetCode: code } })) {
          suffix++;
          code = `${v.sku}-${String(suffix).padStart(3, '0')}`;
        }

        await tx.inventoryItem.create({
          data: {
            productVariantId: variant.id,
            assetCode: code,
            status: 'AVAILABLE',
            condition: 'NEW',
            createdBy: creatorId
          }
        });
      }
    }

    return await tx.product.findFirst({
      where: { id: product.id, isDeleted: false },
      include: {
        category: true,
        variants: {
          where: { isDeleted: false },
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
            inventoryItems: { where: { isDeleted: false } }
          }
        }
      }
    });
  });
};

export const updateProduct = async (id, data, updaterId) => {
  const product = await productsRepo.findById(id);
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  const updateData = {
    updatedBy: updaterId
  };

  if (data.categoryId) {
    const categoryExists = await prisma.category.findFirst({
      where: { id: data.categoryId, isDeleted: false }
    });
    if (!categoryExists) {
      throw new BadRequestError('Target category does not exist');
    }
    updateData.categoryId = data.categoryId;
  }

  if (data.name && data.name !== product.name) {
    updateData.name = data.name;
    updateData.slug = await makeUniqueSlug(data.name, 'product', prisma);
  }

  if (data.description !== undefined) {
    updateData.description = data.description;
  }

  if (data.isActive !== undefined) {
    updateData.isActive = data.isActive;
  }

  return await prisma.$transaction(async (tx) => {
    const productUpdated = await tx.product.update({
      where: { id },
      data: updateData
    });

    if (data.variants && Array.isArray(data.variants)) {
      for (const v of data.variants) {
        if (v.id) {
          await tx.productVariant.update({
            where: { id: v.id },
            data: {
              sku: v.sku,
              brand: v.brand,
              manufacturer: v.manufacturer,
              color: v.color,
              size: v.size,
              updatedBy: updaterId
            }
          });

          // Reconcile physical inventory items
          const currentCount = await tx.inventoryItem.count({
            where: { productVariantId: v.id, isDeleted: false }
          });

          const newQty = Number(v.quantity) || 0;
          if (newQty > currentCount) {
            const diff = newQty - currentCount;
            for (let i = 0; i < diff; i++) {
              let suffix = 1;
              let code = `${v.sku}-${String(suffix).padStart(3, '0')}`;
              while (await tx.inventoryItem.findFirst({ where: { assetCode: code } })) {
                suffix++;
                code = `${v.sku}-${String(suffix).padStart(3, '0')}`;
              }

              await tx.inventoryItem.create({
                data: {
                  productVariantId: v.id,
                  assetCode: code,
                  status: 'AVAILABLE',
                  condition: 'NEW',
                  createdBy: updaterId
                }
              });
            }
          } else if (newQty < currentCount) {
            const diff = currentCount - newQty;
            const availableItems = await tx.inventoryItem.findMany({
              where: { productVariantId: v.id, status: 'AVAILABLE', isDeleted: false },
              take: diff
            });
            for (const item of availableItems) {
              await tx.inventoryItem.update({
                where: { id: item.id },
                data: { isDeleted: true, deletedAt: new Date(), deletedBy: updaterId }
              });
            }
          }
        }
      }
    }

    return await tx.product.findFirst({
      where: { id, isDeleted: false },
      include: {
        category: true,
        variants: {
          where: { isDeleted: false },
          include: {
            images: {
              orderBy: { sortOrder: 'asc' }
            },
            inventoryItems: {
              where: { isDeleted: false }
            }
          }
        }
      }
    });
  });
};

export const deleteProduct = async (id, deleterId) => {
  const product = await productsRepo.findById(id);
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  return await productsRepo.softDelete(id, deleterId);
};
