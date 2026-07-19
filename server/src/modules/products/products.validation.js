import { z } from 'zod';

export const createProductSchema = z.object({
  body: z.object({
    categoryId: z.string().uuid('Invalid Category ID'),
    name: z.string().trim().min(1, 'Product name is required').max(200),
    description: z.string().trim().max(1000).nullable().optional(),
    isActive: z.boolean().optional(),
    variants: z.array(z.object({
      sku: z.string().trim().min(3, 'SKU must be at least 3 characters').max(50),
      brand: z.string().trim().max(100).nullable().optional(),
      manufacturer: z.string().trim().max(100).nullable().optional(),
      color: z.string().trim().max(50).nullable().optional(),
      size: z.string().trim().max(50).nullable().optional(),
      quantity: z.number().int().nonnegative().optional()
    })).min(1, 'At least one variant must be provided')
  })
});

export const updateProductSchema = z.object({
  body: z.object({
    categoryId: z.string().uuid('Invalid Category ID').optional(),
    name: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    isActive: z.boolean().optional(),
    variants: z.array(z.object({
      id: z.string().uuid('Invalid Variant ID').optional(),
      sku: z.string().trim().min(3).max(50).optional(),
      brand: z.string().trim().max(100).nullable().optional(),
      manufacturer: z.string().trim().max(100).nullable().optional(),
      color: z.string().trim().max(50).nullable().optional(),
      size: z.string().trim().max(50).nullable().optional(),
      quantity: z.number().int().nonnegative().optional()
    })).optional()
  })
});

export const listProductsQuerySchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).default('1'),
    limit: z.string().regex(/^\d+$/).transform(Number).default('12'),
    search: z.string().optional(),
    categoryId: z.string().uuid().optional(),
    sort: z.enum(['name_asc', 'name_desc', 'date_asc', 'date_desc']).default('name_asc')
  })
});

export default {
  createProductSchema,
  updateProductSchema,
  listProductsQuerySchema
};

