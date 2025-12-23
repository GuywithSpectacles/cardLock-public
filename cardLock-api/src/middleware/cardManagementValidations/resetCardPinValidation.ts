// src/middleware/cardManagementValidations/resetCardPinValidation.ts

import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errorHandler.js';
import { logger } from '../../config/logger.js';

// Reset PIN schema
const resetCardPinSchema = z.object({
  email: z.string().email('Valid email address is required'),
});

// Card number param schema
const cardNumberParamSchema = z.object({
  cardNumber: z.string().min(1, 'Card number is required'),
});

/**
 * Validate reset card PIN request
 */
export const validateResetCardPin = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validatedBody = resetCardPinSchema.parse(req.body);
    const validatedParams = cardNumberParamSchema.parse(req.params);
    
    (req as any).validatedBody = validatedBody;
    (req as any).validatedParams = validatedParams;
    
    logger.debug('Reset card PIN validation successful', {
      cardNumber: validatedParams.cardNumber.substring(0, 10) + '...',
      email: validatedBody.email,
    });
    
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map(
        (err) => `${err.path.join('.')}: ${err.message}`
      );
      
      logger.warn('Reset card PIN validation failed', {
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