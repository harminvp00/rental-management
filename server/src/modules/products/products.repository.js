import { prisma } from '../../config/database.js';

export const findManyAndCount = async ({ page, limit, search, categoryId, sort }) => {
  const skip = (page - 1) * limit;
  const where = { isDeleted: false };

  if (categoryId) {
    where.categoryId = categoryId;
  }

  if (search) {
    const sanitizedSearch = `%${search}%`;
    const matchedProducts = await prisma.$queryRaw`
      SELECT p.id FROM products p
      LEFT JOIN product_variants pv ON p.id = pv.product_id
      WHERE (p.name ILIKE ${sanitizedSearch} OR pv.sku ILIKE ${sanitizedSearch})
        AND p.is_deleted = false
      GROUP BY p.id
    `;
    const matchedIds = matchedProducts.map(p => p.id);
    if (matchedIds.length === 0) {
      return { products: [], totalRecords: 0 };
    }
    where.id = { in: matchedIds };
  }

  let orderBy = { name: 'asc' };
  if (sort === 'name_desc') {
    orderBy = { name: 'desc' };
  } else if (sort === 'date_asc') {
    orderBy = { createdAt: 'asc' };
  } else if (sort === 'date_desc') {
    orderBy = { createdAt: 'desc' };
  }

  const [products, totalRecords] = await Promise.all([
    prisma.product.findMany({
      where,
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
      },
      orderBy,
      skip,
      take: limit
    }),
    prisma.product.count({ where })
  ]);

  return { products, totalRecords };
};

export const findById = async (id) => {
  return await prisma.product.findFirst({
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
};

export const findBySlug = async (slug) => {
  return await prisma.product.findFirst({
    where: { slug, isDeleted: false },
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
};

export const create = async (productData, variantsData) => {
  return await prisma.product.create({
    data: {
      name: productData.name,
      slug: productData.slug,
      description: productData.description || null,
      categoryId: productData.categoryId,
      isActive: productData.isActive !== undefined ? productData.isActive : true,
      createdBy: productData.createdBy,
      variants: {
        create: variantsData.map(v => ({
          sku: v.sku,
          brand: v.brand || null,
          manufacturer: v.manufacturer || null,
          color: v.color || null,
          size: v.size || null,
          isActive: true,
          createdBy: productData.createdBy
        }))
      }
    },
    include: {
      category: true,
      variants: {
        include: {
          images: true,
          inventoryItems: true
        }
      }
    }
  });
};

export const update = async (id, updateData) => {
  return await prisma.product.update({
    where: { id },
    data: updateData,
    include: {
      category: true,
      variants: {
        where: { isDeleted: false },
        include: {
          images: true,
          inventoryItems: {
            where: { isDeleted: false }
          }
        }
      }
    }
  });
};

export const softDelete = async (id, deletedBy) => {
  return await prisma.$transaction(async (tx) => {
    // Soft delete the product
    const product = await tx.product.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy
      }
    });

    // Soft delete all variants of the product
    await tx.productVariant.updateMany({
      where: { productId: id, isDeleted: false },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy
      }
    });

    return product;
  });
};
