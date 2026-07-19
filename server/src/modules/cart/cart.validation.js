import { z } from 'zod';

export const addCartItemSchema = z.object({
  body: z.object({
    productVariantId: z.string().uuid('Invalid Product Variant ID'),
    rentalPeriodId: z.string().uuid('Invalid Rental Period ID'),
    startDate: z.string().refine(val => !isNaN(Date.parse(val)), { message: 'Invalid start date' }),
    endDate: z.string().refine(val => !isNaN(Date.parse(val)), { message: 'Invalid end date' }),
    quantity: z.number().int().positive('Quantity must be at least 1').default(1)
  }).refine((data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return end > start;
  }, {
    message: 'End date must be after start date',
    path: ['endDate']
  })
});

export const updateCartItemSchema = z.object({
  body: z.object({
    startDate: z.string().refine(val => !isNaN(Date.parse(val)), { message: 'Invalid start date' }).optional(),
    endDate: z.string().refine(val => !isNaN(Date.parse(val)), { message: 'Invalid end date' }).optional(),
    quantity: z.number().int().positive('Quantity must be at least 1').optional()
  }).refine((data) => {
    if (data.startDate && data.endDate) {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return end > start;
    }
    return true;
  }, {
    message: 'End date must be after start date',
    path: ['endDate']
  })
});

export const checkoutCartSchema = z.object({
  body: z.object({
    deliveryMethod: z.enum(['STANDARD', 'PICKUP'], { required_error: 'Delivery method is required' }),
    shippingAddressId: z.string().uuid('Invalid shipping address ID').or(z.literal('')).optional().nullable(),
    billingAddressId: z.string().uuid('Invalid billing address ID').or(z.literal('')).optional().nullable(),
    paymentMethod: z.enum(['CASH', 'CARD', 'UPI', 'BANK_TRANSFER']).default('CARD'),
    cardNumber: z.string().optional(),
    cardName: z.string().optional(),
    cardExpiry: z.string().optional(),
    cardCvc: z.string().optional()
  })
});
