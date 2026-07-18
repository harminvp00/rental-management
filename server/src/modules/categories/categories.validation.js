import { z } from 'zod';

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Category name is required').max(100),
    parentCategoryId: z.string().uuid().nullable().optional(),
    description: z.string().trim().max(500).nullable().optional(),
    isActive: z.boolean().optional()
  })
});

export const updateCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(100).optional(),
    parentCategoryId: z.string().uuid().nullable().optional(),
    description: z.string().trim().max(500).nullable().optional(),
    isActive: z.boolean().optional()
  })
});

export default { createCategorySchema, updateCategorySchema };
