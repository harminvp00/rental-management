import { z } from 'zod';

export const createVariantSchema = z.object({
  body: z.object({
    sku: z.string().trim().min(3, 'SKU must be at least 3 characters').max(50),
    brand: z.string().trim().max(100).nullable().optional(),
    manufacturer: z.string().trim().max(100).nullable().optional(),
    color: z.string().trim().max(50).nullable().optional(),
    size: z.string().trim().max(50).nullable().optional()
  })
});

export const updateVariantSchema = z.object({
  body: z.object({
    sku: z.string().trim().min(3).max(50).optional(),
    brand: z.string().trim().max(100).nullable().optional(),
    manufacturer: z.string().trim().max(100).nullable().optional(),
    color: z.string().trim().max(50).nullable().optional(),
    size: z.string().trim().max(50).nullable().optional(),
    isActive: z.boolean().optional()
  })
});

export default {
  createVariantSchema,
  updateVariantSchema
};
