// src/middleware/cardManagementValidations/cardLookupValidation.ts
import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errorHandler.js';
import { logger } from '../../config/logger.js';

// Valid search types from WEX documentation
const searchTypeEnum = z.enum([
  'NUMBER',    // Card Number
  'UNIT',      // Unit Number
  'DRIVERID',  // Driver ID
  'DRIVERNAME' // Driver Name
]);

// Card lookup query parameters schema
const cardLookupQuerySchema = z.object({
  // Pagination
  page: z.coerce
    .number()
    .int()
    .min(1, 'Page must be at least 1')
    .optional()
    .default(1),
  
  limit: z.coerce
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit cannot exceed 100')
    .optional()
    .default(10),

  // Search filters
  searchType: searchTypeEnum.optional(),
  
  searchParam: z.string()
    .trim()
    .max(50, 'Search parameter must be less than 50 characters')
    .optional(),

  // Status filter
  status: z.enum(['A', 'H', 'U', 'I', 'ALL'])
    .optional()
    .describe('A=Active, H=Hold, U=Fraud, I=Inactive, ALL=All statuses'),

  // Payroll use filter
  payrUse: z.enum(['B', 'P', 'N'])
    .optional()
    .describe('P=Payroll Only, B=Both, N=Company Only'),
})
.refine(
  (data) => {
    // If searchParam is provided, searchType must also be provided
    if (data.searchParam && !data.searchType) {
      return false;
    }
    return true;
  },
  {
    message: 'searchType is required when searchParam is provided',
    path: ['searchType'],
  }
);

// Middleware to validate card lookup query parameters
export const validateCardLookupQuery = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validated = cardLookupQuerySchema.parse(req.query);
    
    // Attach validated data to request
    (req as any).validatedQuery = validated;
    
    logger.debug('Card lookup query validation successful', {
      validated,
    });
    
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map(
        (err) => `${err.path.join('.')}: ${err.message}`
      );
      
      logger.warn('Card lookup query validation failed', {
        errors: messages,
        query: req.query,
      });
      
      next(new ValidationError(messages.join(', ')));
    } else {
      next(error);
    }
  }
};

// Export types
export type CardLookupQuery = z.infer<typeof cardLookupQuerySchema>;
export type SearchType = z.infer<typeof searchTypeEnum>;