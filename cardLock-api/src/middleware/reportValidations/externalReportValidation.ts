// src/middleware/reportValidations/externalReportValidation.ts

import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config/logger.js';
import { AppError } from '../errorHandler.js';

/**
 * Validation schema for External Report (Pricing Report)
 */
const externalReportSchema = z.object({
  // Required date range
  startDate: z.string().datetime({
    message: 'startDate must be a valid ISO 8601 date-time string',
  }),

  endDate: z.string().datetime({
    message: 'endDate must be a valid ISO 8601 date-time string',
  }),

  // View format (CSV or PDF only)
  viewFormat: z.enum(['CSV', 'PDF']).optional().default('CSV'),

  // Optional report name
  reportName: z.string().optional(),
}).refine(
  (data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return end >= start;
  },
  {
    message: 'endDate must be greater than or equal to startDate',
  }
);

/**
 * Middleware: Validate External Report request
 */
export const validateExternalReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = externalReportSchema.parse(req.query);
    (req as any).validatedQuery = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      logger.warn('External Report validation failed', {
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
 * Validation schema for report ID parameter
 */
const reportIdSchema = z.object({
  reportId: z.string().uuid({
    message: 'reportId must be a valid UUID',
  }),
});

/**
 * Middleware: Validate report ID parameter
 */
export const validateReportId = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = reportIdSchema.parse(req.params);
    (req as any).validatedParams = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      logger.warn('Report ID validation failed', {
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
 *     ExternalReportRow:
 *       type: object
 *       properties:
 *         SITE NUMBER:
 *           type: string
 *           example: "519384"
 *         NAME:
 *           type: string
 *           example: "ESSO VICTORIA"
 *         LOCATION:
 *           type: string
 *           example: "VICTORIA"
 *         PROV.:
 *           type: string
 *           example: "BC"
 *         PRODUCT:
 *           type: string
 *           example: "ULSD"
 *         NET PRICE:
 *           type: number
 *           example: 119.40
 *         FET:
 *           type: number
 *           example: 0.78
 *         PFT:
 *           type: number
 *           example: 2.92
 *         PCT:
 *           type: number
 *           example: 0.00
 *         LOCAL:
 *           type: number
 *           example: 1.07
 *         PRICE/LTR.:
 *           type: number
 *           example: 1.113
 *         GST/HST/FNT:
 *           type: number
 *           example: 1.03
 *         PST/QST:
 *           type: number
 *           example: 0.00
 *         TOTAL PRICE:
 *           type: number
 *           example: 1.113
 *         PRICE CHANGE:
 *           type: string
 *           example: ""
 */