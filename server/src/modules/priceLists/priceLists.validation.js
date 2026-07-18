import { z } from 'zod';

export const createPriceListSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Price list name is required').max(200),
    isActive: z.boolean().optional(),
    validFrom: z.string().datetime({ message: 'validFrom must be a valid ISO datetime string' }).or(z.string().refine(val => !isNaN(Date.parse(val)), { message: 'validFrom must be a valid date string' })),
    validTo: z.string().datetime().or(z.string().refine(val => !isNaN(Date.parse(val)))).nullable().optional(),
    items: z.array(z.object({
      productVariantId: z.string().uuid('Invalid Product Variant ID'),
      rentalPeriodId: z.string().uuid('Invalid Rental Period ID'),
      price: z.number().nonnegative('Price must be a non-negative number')
    })).min(1, 'Price list must contain at least one item')
  })
});

export const updatePriceListSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(200).optional(),
    isActive: z.boolean().optional(),
    validFrom: z.string().datetime().or(z.string().refine(val => !isNaN(Date.parse(val)))).optional(),
    validTo: z.string().datetime().or(z.string().refine(val => !isNaN(Date.parse(val)))).nullable().optional(),
    items: z.array(z.object({
      productVariantId: z.string().uuid('Invalid Product Variant ID'),
      rentalPeriodId: z.string().uuid('Invalid Rental Period ID'),
      price: z.number().nonnegative('Price must be a non-negative number')
    })).optional()
  })
});

export const getVariantPriceSchema = z.object({
  params: z.object({
    variantId: z.string().uuid('Invalid variant ID in params')
  }),
  query: z.object({
    periodId: z.string().uuid('Invalid period ID in query')
  })
});
