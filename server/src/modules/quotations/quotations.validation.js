import { z } from 'zod';

const quotationItemSchema = z.object({
  productVariantId: z.string().uuid('Invalid Product Variant ID'),
  rentalPeriodId: z.string().uuid('Invalid Rental Period ID'),
  quantity: z.number().int().positive('Quantity must be at least 1').default(1),
  unitPrice: z.number().positive('Price must be greater than 0'),
  startDate: z.string().refine(val => !isNaN(Date.parse(val)), { message: 'Invalid start date' }).optional().nullable(),
  endDate: z.string().refine(val => !isNaN(Date.parse(val)), { message: 'Invalid end date' }).optional().nullable()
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
});

export const createQuotationSchema = z.object({
  body: z.object({
    customerId: z.string().uuid('Invalid Customer ID'),
    validUntil: z.string().refine(val => !isNaN(Date.parse(val)), { message: 'Invalid valid until date' }).optional().nullable(),
    status: z.enum(['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED']).optional(),
    items: z.array(quotationItemSchema).min(1, 'Quotation must have at least one item')
  })
});

export const updateQuotationSchema = z.object({
  body: z.object({
    validUntil: z.string().refine(val => !isNaN(Date.parse(val)), { message: 'Invalid date' }).optional().nullable(),
    status: z.enum(['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED']).optional(),
    items: z.array(quotationItemSchema).optional()
  })
});
