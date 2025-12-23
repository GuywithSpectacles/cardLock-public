// src/middleware/reportValidations/cardStatusValidation.ts

import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config/logger.js';
import { AppError } from '../errorHandler.js';

/**
 * Validation schema for Card Status Report
 */
const cardStatusReportSchema = z.object({
  // Filter parameters
  status: z
    .enum(['Active', 'Inactive', 'Hold', 'Deleted', 'Follows', 'Hold For Fraud'])
    .optional(),

  // View format
  viewFormat: z.enum(['PDF', 'Excel', 'JSON']).optional().default('JSON'),

  // Optional fields
  includeLastUsage: z
    .string()
    .transform((val) => val === 'true')
    .optional(),
  includeSmartFundsBalance: z
    .string()
    .transform((val) => val === 'true')
    .optional(),

  // Additional prompts (Excel only) - comma-separated list
  additionalPrompts: z.string().optional(),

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
}).refine(
  (data) => {
    // If Excel format and additionalPrompts provided, validate the prompt IDs
    if (data.viewFormat === 'Excel' && data.additionalPrompts) {
      const validPrompts = [
        'BILL', 'BDAY', 'CNUM', 'DLIC', 'DLST', 'FINI', 'HUBO',
        'LNAM', 'ODOM', 'PONO', 'PPIN', 'REEH', 'REET', 'SOCN',
        'SUBF', 'TRLR', 'TRIP', 'TLIC', 'TLST', 'UNIT'
      ];

      const prompts = data.additionalPrompts.split(',').map(p => p.trim().toUpperCase());
      const invalidPrompts = prompts.filter(p => !validPrompts.includes(p));

      if (invalidPrompts.length > 0) {
        return false;
      }
    }
    return true;
  },
  {
    message: 'Invalid additional prompt IDs provided',
  }
);

/**
 * Middleware: Validate Card Status Report request
 */
export const validateCardStatusReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = cardStatusReportSchema.parse(req.query);
    (req as any).validatedQuery = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      logger.warn('Card Status Report validation failed', {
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
 *     CardStatusRow:
 *       type: object
 *       properties:
 *         Carrier Name:
 *           type: string
 *           example: "John Doe"
 *         Carrier ID:
 *           type: string
 *           example: "CARR001"
 *         Card Number:
 *           type: string
 *           example: "7083057500030807531"
 *         Policy #:
 *           type: number
 *           example: 1
 *         Status:
 *           type: string
 *           example: "ACTIVE"
 *         Infos Source:
 *           type: string
 *           example: "BOTH"
 *         Override:
 *           type: number
 *           example: 0
 *         Limit Source:
 *           type: string
 *           example: "POLICY"
 *         Driver ID:
 *           type: string
 *           example: "DRV001"
 *         Driver Name:
 *           type: string
 *           example: "John Doe"
 *         X-Ref:
 *           type: string
 *           example: "REF001"
 *         Card Cash Advance:
 *           type: number
 *           example: 500.00
 *         Payr-Status:
 *           type: string
 *           example: "FOLLOWS"
 *         Card Hours:
 *           type: number
 *           example: 24
 *         Card Min Hours:
 *           type: number
 *           example: 0
 *         Policy Cash Advance:
 *           type: number
 *           example: 1000.00
 *         Hand Enter:
 *           type: string
 *           example: "POLICY"
 *         Day Of Week:
 *           type: string
 *           example: "ALL"
 *         Expire Date:
 *           type: string
 *           example: "2025-12-31"
 */