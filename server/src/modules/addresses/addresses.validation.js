import { z } from 'zod';

export const createAddressSchema = z.object({
  body: z.object({
    addressType: z.enum(['BILLING', 'SHIPPING', 'BOTH']).default('SHIPPING'),
    line1: z.string().trim().min(3, 'Address line 1 is required'),
    line2: z.string().trim().optional(),
    city: z.string().trim().min(2, 'City is required'),
    state: z.string().trim().min(2, 'State is required'),
    country: z.string().trim().min(2, 'Country is required'),
    postalCode: z.string().trim().min(3, 'Postal code is required'),
    isDefault: z.boolean().default(false)
  })
});

export const updateAddressSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid address ID format')
  }),
  body: z.object({
    addressType: z.enum(['BILLING', 'SHIPPING', 'BOTH']),
    line1: z.string().trim().min(3, 'Address line 1 is required'),
    line2: z.string().trim().optional(),
    city: z.string().trim().min(2, 'City is required'),
    state: z.string().trim().min(2, 'State is required'),
    country: z.string().trim().min(2, 'Country is required'),
    postalCode: z.string().trim().min(3, 'Postal code is required'),
    isDefault: z.boolean().default(false)
  })
});
