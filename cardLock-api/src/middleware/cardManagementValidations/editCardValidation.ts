// src/middleware/cardManagementValidations/editCardValidation.ts

import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errorHandler.js';
import { logger } from '../../config/logger.js';

// Card status update schema
const updateCardStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'HOLD', 'INACTIVE'], {
    message: 'Status must be ACTIVE, HOLD, or INACTIVE',
  }),
});

// Card number param schema
const cardNumberParamSchema = z.object({
  cardNumber: z.string().min(1, 'Card number is required'),
});

/**
 * Validate card status update request
 */
export const validateUpdateCardStatus = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Validate body
    const validatedBody = updateCardStatusSchema.parse(req.body);
    
    // Validate params
    const validatedParams = cardNumberParamSchema.parse(req.params);
    
    // Attach validated data
    (req as any).validatedBody = validatedBody;
    (req as any).validatedParams = validatedParams;
    
    logger.debug('Card status update validation successful', {
      cardNumber: validatedParams.cardNumber.substring(0, 10) + '...',
      status: validatedBody.status,
    });
    
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map(
        (err) => `${err.path.join('.')}: ${err.message}`
      );
      
      logger.warn('Card status update validation failed', {
        errors: messages,
        body: req.body,
        params: req.params,
      });
      
      next(new ValidationError(messages.join(', ')));
    } else {
      next(error);
    }
  }
};

// Export types
export type UpdateCardStatusBody = z.infer<typeof updateCardStatusSchema>;
export type CardNumberParam = z.infer<typeof cardNumberParamSchema>;