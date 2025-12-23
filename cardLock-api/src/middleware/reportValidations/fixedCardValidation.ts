// src/middleware/reportValidations/fixedCardValidation.ts

import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config/logger.js';
import { AppError } from '../errorHandler.js';

/**
 * Validation schema for Fixed Card Export report
 */
const fixedCardReportSchema = z
  .object({
    // Date filter - OPTIONAL (only required for immediate mode)
    createdSince: z.string().datetime().optional(),

    // Schedule parameters (mode 2)
    scheduleId: z.string().uuid().optional(),
    reportName: z.string().optional(),
    scheduleEnabled: z.coerce.boolean().optional().default(true),
    frequency: z
      .enum(['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly'])
      .optional(),
    timezone: z.string().optional().default('America/Chicago'),
    weeklyDays: z.string().optional(),
    monthlyDay: z.coerce.number().int().min(1).max(28).optional(),
    quarterlyStartMonth: z.coerce.number().int().min(1).max(12).optional(),
    quarterlyStartDay: z.coerce.number().int().min(1).max(28).optional(),
    yearlyMonth: z.coerce.number().int().min(1).max(12).optional(),
    yearlyDay: z.coerce.number().int().min(1).max(28).optional(),
    emailAddress: z.string().email().optional(),
  })
  .refine(
    (data) => {
      // Mode 2: Scheduling (reportName + frequency present)
      const isScheduling = data.reportName && data.frequency;

      // Mode 1: Immediate (no scheduling params)
      const isImmediate = !isScheduling;

      // If immediate, createdSince is REQUIRED
      if (isImmediate && !data.createdSince) {
        return false;
      }

      return true;
    },
    {
      message:
        'createdSince is required for immediate report generation, OR provide reportName and frequency for scheduling',
    }
  );

/**
 * Middleware: Validate Fixed Card Export report request
 */
export const validateFixedCardReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = fixedCardReportSchema.parse(req.query);
    (req as any).validatedQuery = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      logger.warn('Fixed Card Export report validation failed', {
        errors: errorMessages,
      });

      next(
        new AppError(
          `Validation failed: ${errorMessages.map((e) => e.message).join(', ')}`,
          400
        )
      );
    } else {
      next(error);
    }
  }
};

/**
 * @swagger
 * components:
 *   schemas:
 *     FixedCardRow:
 *       type: object
 *       properties:
 *         Card #:
 *           type: string
 *           example: "7083057500031867534"
 *         Limit.C-Store/Groceries - Source:
 *           type: string
 *           example: "POLICY"
 *         Card.Card Status:
 *           type: string
 *           example: "ACTIVE"
 *         Card.Policy:
 *           type: number
 *           example: 1
 *         Card.Refreshing Limit: Daily Amount:
 *           type: number
 *           example: 500.00
 */