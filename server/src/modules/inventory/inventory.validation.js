import { z } from 'zod';

const inventoryStatuses = ['AVAILABLE', 'RESERVED', 'RENTED', 'IN_TRANSIT', 'IN_REPAIR', 'DAMAGED', 'RETIRED'];
const inventoryConditions = ['NEW', 'GOOD', 'FAIR', 'DAMAGED', 'UNUSABLE'];

export const createInventorySchema = z.object({
  body: z.object({
    productVariantId: z.string().uuid('Invalid Product Variant ID'),
    status: z.enum(inventoryStatuses).optional(),
    condition: z.enum(inventoryConditions).optional(),
    location: z.string().trim().max(200).nullable().optional()
  })
});

export const updateInventorySchema = z.object({
  body: z.object({
    version: z.number().int('Version must be an integer'),
    status: z.enum(inventoryStatuses).optional(),
    condition: z.enum(inventoryConditions).optional(),
    location: z.string().trim().max(200).nullable().optional()
  })
});

export const listInventoryQuerySchema = z.object({
  query: z.object({
    status: z.enum(inventoryStatuses).optional(),
    variantId: z.string().uuid('Invalid variant ID').optional()
  })
});
