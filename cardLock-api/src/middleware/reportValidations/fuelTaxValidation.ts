// src/middleware/reportValidations/fuelTaxValidation.ts

import { z } from 'zod';
import { validate } from '../validation.js';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config/logger.js';
import { AppError } from '../errorHandler.js';

// Product types enum
const ProductTypeEnum = z.enum([
  'All Diesel Products',
  'All Fuel Products',
  'APRO - AUTO PROPANE',
  'AVGS - AVIATION GAS',
  'BDSL - BIO DIESEL - NEW',
  'BPRP - MISC PROPANE',
  'DEF  - DIESEL EXHAUST FLUID UREA',
  'DSL  - DIESEL',
  'DSLM - MEXICO DIESEL',
  'FURN - FURNACE OIL',
  'GAS  - GASOLINE',
  'GASM - MEXICO GAS MAGNA',
  'GASP - Premium Gas Mexico',
  'JET  - JET FUEL',
  'KERO - KEROSENE',
  'MDSL - MARKED DIESEL',
  'MGAS - TAX EXEMPT GAS',
  'MRFR - MARKED RFR',
  'NGAS - NATURAL GAS',
  'PROP - PROPANE',
  'RFR  - REEFER',
  'RFRM - THERMO',
  'ULSD - ULTRA LOW SULFUR DIESEL',
]);

// State enum (all US states and Canadian provinces)
const StateEnum = z.enum([
  'ALL',
  'Alberta',
  'Arizona',
  'Arkansas',
  'Alabama',
  'Alaska',
  'British Columbia',
  'Connecticut',
  'Colorado',
  'California',
  'District of Columbia',
  'Delaware',
  'Florida',
  'Georgia',
  'Hawaii',
  'Indiana',
  'Illinois',
  'Idaho',
  'Iowa',
  'Kentucky',
  'Kansas',
  'Louisiana',
  'Manitoba',
  'Montana',
  'Mississippi',
  'Missouri',
  'Minnesota',
  'Michigan',
  'Maine',
  'Maryland',
  'Massachusetts',
  'Newfoundland',
  'New Brunswick',
  'Nunavut',
  'NW Territories',
  'Nova Scotia',
  'New York',
  'Nevada',
  'New Mexico',
  'New Jersey',
  'New Hampshire',
  'Nebraska',
  'North Dakota',
  'North Carolina',
  'Ontario',
  'Oregon',
  'Oklahoma',
  'Ohio',
  'Prince Edward Island',
  'Pennsylvania',
  'Quebec',
  'Rhode Island',
  'Saskatchewan',
  'South Dakota',
  'South Carolina',
  'Tennessee',
  'Texas',
  'Utah',
  'Vermont',
  'Virginia',
  'Washington',
  'Wyoming',
  'West Virginia',
  'Wisconsin',
  'Yukon',
]);

// View format enum
const ViewFormatEnum = z.enum(['PDF', 'CSV', 'Excel', 'Text']);

// Report type enum
const ReportTypeEnum = z.enum([
  'build-custom-transaction',
  'card-status',
  'dealer-transaction',
  'enhanced-transaction',
  'external-reports',
  'fixed-card-export',
  'fuel-summary',
  'fuel-tax',
  'inclusive-canadian-fuel-tax',
  'reject-transaction',
  'transaction',
  'volume-by-state-province',
]);

/**
 * Validation schema for fuel tax report endpoint
 * - startDate/endDate are OPTIONAL (required only for immediate generation)
 * - reportName/frequency trigger schedule creation
 */
const fuelTaxReportSchema = z
  .object({
    // Dates - OPTIONAL (only required for immediate modes)
    startDate: z.string().optional(),
    endDate: z.string().optional(),

    // NEW: Mode 2 flag
    saveReport: z.coerce.boolean().optional().default(false),

    // Filters
    country: z.enum(['United States', 'Canada']).optional(),
    currency: z.enum(['CAD', 'USD']).optional().default('USD'),
    productType: ProductTypeEnum.optional(),
    contract: z.string().optional(),
    state: StateEnum.optional().default('ALL'),

    // View format (for mode 2)
    viewFormat: ViewFormatEnum.optional().default('Excel'),

    // Schedule parameters (mode 3)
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
    reportType: z.enum(['fuel-tax']).optional().default('fuel-tax'),
  })
.refine(
    (data) => {
      // Mode 3: Scheduling (reportName + frequency present)
      const isScheduling = data.reportName && data.frequency;

      // Mode 1 & 2: Immediate (no scheduling params)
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
 * Middleware: Validate fuel tax report request (UPDATED with saveReport)
 */
export const validateFuelTaxReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = fuelTaxReportSchema.parse(req.query);
    (req as any).validatedQuery = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      logger.warn('Fuel tax report validation failed', { errors: errorMessages });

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
 *   parameters:
 *     country:
 *       in: query
 *       name: country
 *       schema:
 *         type: string
 *         enum: [United States, Canada]
 *       description: Filter by country
 *
 *     currency:
 *       in: query
 *       name: currency
 *       schema:
 *         type: string
 *         enum: [CAD, USD]
 *         default: USD
 *       description: Currency type (CAD/Liters or USD/Gallons)
 *
 *     productType:
 *       in: query
 *       name: productType
 *       schema:
 *         type: string
 *         enum:
 *           - All Diesel Products
 *           - All Fuel Products
 *           - ULSD - ULTRA LOW SULFUR DIESEL
 *           - DSL  - DIESEL
 *           - GAS  - GASOLINE
 *       description: Product type filter
 *
 *     contract:
 *       in: query
 *       name: contract
 *       schema:
 *         type: string
 *       description: Contract ID (e.g., "8655 - SIGNATURE FUEL DISTRIBUTORS" or "All Contracts")
 *
 *     state:
 *       in: query
 *       name: state
 *       schema:
 *         type: string
 *         default: ALL
 *       description: State/Province filter
 *
 *     viewFormat:
 *       in: query
 *       name: viewFormat
 *       schema:
 *         type: string
 *         enum: [PDF, CSV, Excel, Text]
 *         default: Excel
 *       description: Output format
 *
 *   schemas:
 *     FuelTaxReportRow:
 *       type: object
 *       properties:
 *         unit:
 *           type: string
 *           example: "7534"
 *         locationName:
 *           type: string
 *           example: "LOVES # 230 TRAVEL STOP"
 *         city:
 *           type: string
 *           example: "LOST HILLS"
 *         state:
 *           type: string
 *           example: "CA"
 *         invoice:
 *           type: string
 *           example: "53103"
 *         postDate:
 *           type: string
 *           format: date
 *           example: "2025-10-16"
 *         tranDate:
 *           type: string
 *           format: date
 *           example: "2025-10-16"
 *         ppu:
 *           type: number
 *           format: double
 *           example: 4.79
 *         volume:
 *           type: number
 *           format: double
 *           example: 38.31
 *         amount:
 *           type: number
 *           format: double
 *           example: 158.51
 *         stateTax:
 *           type: number
 *           format: double
 *           example: 15.52
 *         federalTax:
 *           type: number
 *           format: double
 *           example: 9.42
 *
 *     FuelTaxReportData:
 *       type: object
 *       properties:
 *         carrierName:
 *           type: string
 *           example: "SIGNATURE FUEL DISTRIBUTORS"
 *         startDate:
 *           type: string
 *           format: date
 *           example: "2025-09-28"
 *         endDate:
 *           type: string
 *           format: date
 *           example: "2025-10-28"
 *         fuelType:
 *           type: string
 *           example: "All Fuel Products"
 *         carrierId:
 *           type: string
 *           example: "998011"
 *         contractId:
 *           type: string
 *           example: "3731"
 *         currency:
 *           type: string
 *           example: "USD/Gallons"
 *         state:
 *           type: string
 *           example: "ALL"
 *         totalRecords:
 *           type: integer
 *           example: 2
 *         byState:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               state:
 *                 type: string
 *               transactions:
 *                 type: array
 *                 items:
 *                   $ref: '#/components/schemas/FuelTaxReportRow'
 *               totals:
 *                 type: object
 *                 properties:
 *                   volume:
 *                     type: number
 *                   amount:
 *                     type: number
 *                   stateTax:
 *                     type: number
 *                   federalTax:
 *                     type: number
 *         grandTotals:
 *           type: object
 *           properties:
 *             volume:
 *               type: number
 *               example: 210.32
 *             amount:
 *               type: number
 *               example: 697.43
 *             stateTax:
 *               type: number
 *               example: 61.96
 *             federalTax:
 *               type: number
 *               example: 51.72
 */