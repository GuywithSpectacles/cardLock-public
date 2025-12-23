// src/middleware/reportValidations/stateProvinceVolumeValidation.ts

import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config/logger.js';
import { AppError } from '../errorHandler.js';

// Currency/Unit enum
const CurrencyUnitEnum = z.enum(['CAD/Liters', 'USD/Gallons'], {
  message: 'Currency must be CAD/Liters or USD/Gallons',
});

// Product Type enum
const ProductTypeEnum = z.enum([
  'All Diesel Products',
  'All Fuel Products',
  'APRO - AUTO PROPANE',
  'AVGS - AVIATION GAS',
  'BDSL - BIO DIESEL - NEW',
  'BPRP - MISC PROPANE',
  'DEF - DIESEL EXHAUST FLUID UREA',
  'DSL - DIESEL',
  'DSLM - MEXICO DIESEL',
  'FURN - FURNACE OIL',
  'GAS - GASOLINE',
  'GASM - MEXICO GAS MAGNA',
  'GASP - Premium Gas Mexico',
  'JET - JET FUEL',
  'KERO - KEROSENE',
  'MDSL - MARKED DIESEL',
  'MGAS - TAX EXEMPT GAS',
  'MRFR - MARKED RFR',
  'NGAS - NATURAL GAS',
  'PROP - PROPANE',
  'RFR - REEFER',
  'RFRM - THERMO',
  'ULSD - ULTRA LOW SULFUR DIESEL',
], {
  message: 'Invalid product type',
});

// View Format enum
const ViewFormatEnum = z.enum(['PDF', 'Excel', 'CSV', 'Text'], {
  message: 'View format must be PDF, Excel, CSV, or Text',
});

/**
 * Validation schema for State/Province Volume Summary report
 */
const stateProvinceVolumeReportSchema = z
  .object({
    // Dates - OPTIONAL (only required for immediate mode)
    startDate: z.string().optional(),
    endDate: z.string().optional(),

    // Report Parameters
    currency: CurrencyUnitEnum.optional().default('CAD/Liters'),
    productType: ProductTypeEnum.optional().default('All Diesel Products'),
    contract: z.string().optional(),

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
 * Middleware: Validate State/Province Volume Summary report request
 */
export const validateStateProvinceVolumeReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = stateProvinceVolumeReportSchema.parse(req.query);
    (req as any).validatedQuery = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      logger.warn('State/Province Volume report validation failed', {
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
 *     StateProvinceVolumeSummary:
 *       type: object
 *       properties:
 *         stateProvince:
 *           type: string
 *           example: "BC"
 *         volume:
 *           type: number
 *           example: 207604.14
 *         amount:
 *           type: number
 *           example: 293175.44
 *         currency:
 *           type: string
 *           example: "CAD"
 *         unitMeasure:
 *           type: string
 *           example: "Liters"
 */