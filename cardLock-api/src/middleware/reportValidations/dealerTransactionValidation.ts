// src/middleware/reportValidations/dealerTransactionValidation.ts

import { z } from 'zod';
import { validate } from '../validation.js';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config/logger.js';
import { AppError } from '../errorHandler.js';

// Currency enum
const CurrencyEnum = z.enum(['CAD', 'USD', 'MXN', 'MULTI'], {
  message: 'Currency must be one of: CAD, USD, MXN, MULTI',
});

// Sort options
const SortByEnum = z.enum(['transactionDate', 'posDate', 'cardNumber'], {
  message: 'Sort by must be one of: transactionDate, posDate, cardNumber',
});

// View format enum
const ViewFormatEnum = z.enum(['CSV', 'Excel'], {
  message: 'View format must be CSV or Excel',
});

/**
 * Validation schema for Dealer Transaction report
 */
const dealerTransactionReportSchema = z
  .object({
    // Dates - OPTIONAL (only required for immediate mode)
    startDate: z.string().optional(),
    endDate: z.string().optional(),

    // Display Features
    showFullCardNumber: z.coerce.boolean().optional().default(false),
    currency: CurrencyEnum.optional().default('CAD'),

    // Filters
    contract: z.string().optional(),
    policy: z.string().optional(),
    cardNumber: z.string().optional(),
    locationId: z.string().optional(),
    unit: z.string().optional(),
    country: z.enum(['United States', 'Canada']).optional(),
    state: z.string().optional(),
    city: z.string().optional(),

    // Sorting
    sortBy: SortByEnum.optional().default('transactionDate'),

    // View format
    viewFormat: ViewFormatEnum.optional().default('Excel'),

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

      // If immediate, startDate and endDate are REQUIRED
      if (isImmediate && (!data.startDate || !data.endDate)) {
        return false;
      }

      return true;
    },
    {
      message:
        'startDate and endDate are required for immediate report generation, OR provide reportName and frequency for scheduling',
    }
  )
  .refine(
    (data) => {
      // If dates are provided, validate date range
      if (data.startDate && data.endDate) {
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        return start <= end;
      }
      return true;
    },
    { message: 'Start date must be before or equal to end date' }
  )
  .refine(
    (data) => {
      // If dates are provided, validate 90-day limit
      if (data.startDate && data.endDate) {
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        const daysDiff = Math.ceil(
          (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
        );
        return daysDiff <= 90;
      }
      return true;
    },
    { message: 'Date range cannot exceed 90 days' }
  );

/**
 * Middleware: Validate Dealer Transaction report request
 */
export const validateDealerTransactionReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = dealerTransactionReportSchema.parse(req.query);
    (req as any).validatedQuery = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      logger.warn('Dealer Transaction report validation failed', {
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
 *     DealerTransactionRow:
 *       type: object
 *       properties:
 *         cardNumber:
 *           type: string
 *           example: "7083057500031867534"
 *         ticketNumber:
 *           type: string
 *           example: "1665"
 *         unit:
 *           type: string
 *           example: "1"
 *         productCode:
 *           type: string
 *           example: "105022"
 *         contractId:
 *           type: integer
 *           example: 3731
 *         posDate:
 *           type: string
 *           example: "08/06/25"
 *         odometer:
 *           type: string
 *           example: "1"
 *         address:
 *           type: string
 *           example: "975 HENRY ENG PLACE"
 *         quantity:
 *           type: number
 *           example: 19.5
 *         basePPU:
 *           type: number
 *           example: 1.113
 *         fetRate:
 *           type: number
 *           example: 0.04
 *         pftRate:
 *           type: number
 *           example: 0.1497
 *         netPPU:
 *           type: number
 *           example: 1.3027
 *         gstHstFnt:
 *           type: number
 *           example: 1.03
 *         netAmount:
 *           type: number
 *           example: 21.69
 *         locationNumber:
 *           type: string
 *           example: "519384"
 *         transactionDate:
 *           type: string
 *           example: "08/06/25"
 *         city:
 *           type: string
 *           example: "VICTORIA"
 *         province:
 *           type: string
 *           example: "BC"
 *         accountNumber:
 *           type: string
 *           example: "1690177600008"
 *         customerField:
 *           type: string
 *           example: "HSK EN CANCAD USAUSD"
 *         mftRate:
 *           type: number
 *           example: 0
 *         carbonTaxRate:
 *           type: number
 *           example: 0
 *         pstAmount:
 *           type: number
 *           example: 0
 *         currency:
 *           type: string
 *           example: "CAD"
 *         posTime:
 *           type: string
 *           example: "0216"
 *         policy:
 *           type: string
 *           example: "1"
 *         policyDescription:
 *           type: string
 *           example: "Card Policy"
 */