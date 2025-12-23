// src/middleware/dailyPricingValidation.ts
import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ValidationError } from './errorHandler.js';
import { logger } from '../config/logger.js';

// Validation schemas
const listDailyPricingSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

const updateDailyPricingSchema = z.object({
  filename: z.string().min(1).max(255).optional(),
});

const dailyPricingIdSchema = z.object({
  id: z.string().uuid('Invalid daily pricing ID'),
});

// Middleware functions
export const validateListDailyPricing = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validated = listDailyPricingSchema.parse(req.query);
    (req as any).validatedQuery = validated;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map((err: any) => `${err.path.join('.')}: ${err.message}`);
      logger.warn('Validation failed for list daily pricing', {
        errors: messages,
        query: req.query,
      });
      next(new ValidationError(messages.join(', ')));
    } else {
      next(error);
    }
  }
};

export const validateUpdateDailyPricing = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validated = updateDailyPricingSchema.parse(req.body);
    (req as any).validatedBody = validated;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map((err: any) => `${err.path.join('.')}: ${err.message}`);
      logger.warn('Validation failed for update daily pricing', {
        errors: messages,
        body: req.body,
      });
      next(new ValidationError(messages.join(', ')));
    } else {
      next(error);
    }
  }
};

export const validateDailyPricingId = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validated = dailyPricingIdSchema.parse(req.params);
    (req as any).validatedParams = validated;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map((err: any) => `${err.path.join('.')}: ${err.message}`);
      logger.warn('Validation failed for daily pricing ID', {
        errors: messages,
        params: req.params,
      });
      next(new ValidationError(messages.join(', ')));
    } else {
      next(error);
    }
  }
};

// File upload validation
export const validateFileUpload = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.file) {
    return next(new ValidationError('PDF file is required'));
  }

  // Check file type
  if (req.file.mimetype !== 'application/pdf') {
    return next(new ValidationError('Only PDF files are allowed'));
  }

  // Check file size (10MB max)
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (req.file.size > maxSize) {
    return next(new ValidationError('File size must not exceed 10MB'));
  }

  next();
};