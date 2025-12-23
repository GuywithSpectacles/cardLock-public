// src/middleware/cardManagementValidations/getCardRejectTransValidation.ts

import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errorHandler.js';
import { logger } from '../../config/logger.js';

// Card rejection transactions query schema
const getCardRejectTransQuerySchema = z.object({
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10))
    .refine((val) => val >= 1 && val <= 100, {
      message: 'Limit must be between 1 and 100',
    }),
  startDate: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
      'Start date must be in YYYY-MM-DD format'
    ),
  endDate: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
      'End date must be in YYYY-MM-DD format'
    ),
});

// Card number param schema (reuse from other validations)
const cardNumberParamSchema = z.object({
  cardNumber: z.string().min(1, 'Card number is required'),
});

/**
 * Validate get card rejection transactions request
 */
export const validateGetCardRejectTrans = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Validate params
    const validatedParams = cardNumberParamSchema.parse(req.params);
    
    // Validate query
    const validatedQuery = getCardRejectTransQuerySchema.parse(req.query);
    
    // Additional validation: if both dates provided, startDate must be before endDate
    if (validatedQuery.startDate && validatedQuery.endDate) {
      const start = new Date(validatedQuery.startDate);
      const end = new Date(validatedQuery.endDate);
      
      if (start > end) {
        throw new ValidationError('Start date must be before end date');
      }
    }
    
    // Attach validated data
    (req as any).validatedParams = validatedParams;
    (req as any).validatedQuery = validatedQuery;
    
    logger.debug('Get card rejection transactions validation successful', {
      cardNumber: validatedParams.cardNumber.substring(0, 10) + '...',
      limit: validatedQuery.limit,
      dateRange: validatedQuery.startDate && validatedQuery.endDate
        ? { startDate: validatedQuery.startDate, endDate: validatedQuery.endDate }
        : 'default',
    });
    
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map(
        (err) => `${err.path.join('.')}: ${err.message}`
      );
      
      logger.warn('Get card rejection transactions validation failed', {
        errors: messages,
        params: req.params,
        query: req.query,
      });
      
      next(new ValidationError(messages.join(', ')));
    } else {
      next(error);
    }
  }
};

// Export types
export type GetCardRejectTransQuery = z.infer<typeof getCardRejectTransQuerySchema>;
export type CardNumberParam = z.infer<typeof cardNumberParamSchema>;