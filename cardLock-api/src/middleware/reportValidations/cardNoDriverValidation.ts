// src/middleware/reportValidations/cardNoDriverValidation.ts

import { z } from 'zod';
import { validate } from '../validation.js';

export const validateGetCardsNoDriver = validate({
  query: z.object({
    cardType: z.string().optional(),
    showFullCardNumber: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
  }).optional(),
});

export const validateGetCardsNoDriverPaginated = validate({
  query: z.object({
    cardType: z.string().optional(),
    showFullCardNumber: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    page: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val) : 1))
      .pipe(z.number().min(1, 'Page must be at least 1'))
      .default(1),
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val) : 50))
      .pipe(
        z.number()
          .min(1, 'Limit must be at least 1')
          .max(500, 'Limit cannot exceed 500')
      )
      .default(50),
  }).optional(),
});

export const validateCheckCardNumber = validate({
  params: z.object({
    cardNumber: z
      .string()
      .min(1, 'Card number is required')
      .max(50, 'Card number too long')
      .regex(/^[0-9]+$/, 'Card number must contain only digits'),
  }),
});

export const validateCountCardsNoDriver = validate({
  query: z.object({
    cardType: z.string().optional(),
  }).optional(),
});

/**
 * @swagger
 * components:
 *   schemas:
 *     CardNoDriver:
 *       type: object
 *       properties:
 *         cardNumber:
 *           type: string
 *           example: "7083057500030807531"
 *         hasNoDriverId:
 *           type: boolean
 *           example: true
 */