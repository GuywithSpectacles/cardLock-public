// src/middleware/cardManagementValidations/getCardDetailsValidation.ts

import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errorHandler.js';
import { logger } from '../../config/logger.js';

// Card number param schema
const cardNumberParamSchema = z.object({
  cardNumber: z.string().min(1, 'Card number is required'),
});

/**
 * Validate card details request
 */
export const validateGetCardDetails = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validatedParams = cardNumberParamSchema.parse(req.params);
    
    (req as any).validatedParams = validatedParams;
    
    logger.debug('Get card details validation successful', {
      cardNumber: validatedParams.cardNumber.substring(0, 10) + '...',
    });
    
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map(
        (err) => `${err.path.join('.')}: ${err.message}`
      );
      
      logger.warn('Get card details validation failed', {
        errors: messages,
        params: req.params,
      });
      
      next(new ValidationError(messages.join(', ')));
    } else {
      next(error);
    }
  }
};