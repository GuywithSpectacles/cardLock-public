// src/middleware/reportValidations/transactionValidation.ts

import { z } from 'zod';
import { validate } from '../validation.js';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config/logger.js';
import { AppError } from '../errorHandler.js';

// Currency enum matching the dropdown options
const CurrencyEnum = z.enum(['CAD', 'USD', 'MXN', 'MULTI'], {
  message: 'Currency must be one of: CAD, USD, MXN, MULTI'
});

// Transaction-related validations
export const validateTransactionDateRange = validate({
  query: z.object({
    startDate: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?([+-]\d{2}:\d{2}|Z)$/,
        'Invalid startDate format. Use ISO 8601 date-time (e.g. 2025-08-01T00:00:00-06:00)'
      )
      .refine((date) => {
        const d = new Date(date);
        return !isNaN(d.getTime());
      }, 'Invalid date'),
    endDate: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?([+-]\d{2}:\d{2}|Z)$/,
        'Invalid endDate format. Use ISO 8601 date-time (e.g. 2025-08-30T23:59:59-06:00)'
      )
      .refine((date) => {
        const d = new Date(date);
        return !isNaN(d.getTime());
      }, 'Invalid date'),
    
    // Optional Display Features
    showFullCardNumber: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    
    showOnlyNegative: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    
    currency: CurrencyEnum.optional().default('CAD'),
    
    // Match By Optional Information filters
    policy: z.string().optional(),
    cardNumber: z.string().optional(),
    cardholder: z.string().optional(),
    driverId: z.string().optional(),
    unit: z.string().optional(), // Can be comma-separated for multiple
    subFleet: z.string().optional(),
    odometerMin: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
    odometerMax: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
    
    // Other Infos (comma-separated checkboxes)
    otherInfos: z.string().optional(), // e.g., "BILLING_ID,CARRIER_ID,DRIVER_LICENSE"
    
    // Purchase Items
    purchaseItems: z.string().optional(),
    
    // Location filters
    locationId: z.string().optional(),
    chain: z.string().optional(), // Chain ID (0-101)
    city: z.string().optional(),
    cityExactMatch: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    stateProvince: z.string().optional(),
    country: z.string().optional(),
    
    // Contract and Invoice
    contract: z.string().optional(),
    invoice: z.string().optional(),
    invoiceExactMatch: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    arNumber: z.string().optional(),
    funding: z.string().optional(),
    
    // Dynamic column selection
    columns: z.string().optional(), // Comma-separated column names

    // Scheduled report fields
    reportName: z.string().optional(),
    scheduleEnabled: z.string().optional().transform((val) => val === 'true' || val === '1').pipe(z.boolean()).default(false),
    frequency: z.enum(['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly']).optional(),
    timezone: z.string().optional().default('America/Chicago'),
    weeklyDays: z.string().optional(), // comma-separated, will be parsed in controller
    monthlyDay: z.string().optional().transform((val) => val ? parseInt(val) : undefined),
    quarterlyStartMonth: z.string().optional().transform((val) => val ? parseInt(val) : undefined),
    quarterlyStartDay: z.string().optional().transform((val) => val ? parseInt(val) : undefined),
    yearlyMonth: z.string().optional().transform((val) => val ? parseInt(val) : undefined),
    yearlyDay: z.string().optional().transform((val) => val ? parseInt(val) : undefined),
    emailAddress: z.string().optional(),
    scheduleId: z.string().optional(),
  })
    .refine(
      (data) => {
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        return start <= end;
      },
      { message: 'Start date must be before or equal to end date' }
    )
    .refine(
      (data) => {
        // Validate odometer range if both provided
        if (data.odometerMin !== undefined && data.odometerMax !== undefined) {
          return data.odometerMin <= data.odometerMax;
        }
        return true;
      },
      { message: 'Odometer min must be less than or equal to max' }
    )
    .refine(
      (data) => {
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        const daysDiff = Math.ceil(
          (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
        );
        return daysDiff <= 90;
      },
      { message: 'Date range cannot exceed 90 days' }
    ),
});

export const validateTransactionMonth = validate({
  params: z.object({
    year: z
      .string()
      .regex(/^\d{4}$/, 'Year must be a 4-digit number')
      .refine((year) => {
        const y = parseInt(year);
        return y >= 2000 && y <= 2100;
      }, 'Year must be between 2000 and 2100'),
    month: z
      .string()
      .regex(/^(0?[1-9]|1[0-2])$/, 'Month must be between 1 and 12')
      .transform((month) => {
        return parseInt(month).toString();
      }),
  }),
  query: z.object({
    showFullCardNumber: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    
    showOnlyNegative: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    
    currency: CurrencyEnum.optional().default('CAD'),
    
    // Match By Optional Information filters
    policy: z.string().optional(),
    cardNumber: z.string().optional(),
    cardholder: z.string().optional(),
    driverId: z.string().optional(),
    unit: z.string().optional(),
    subFleet: z.string().optional(),
    odometerMin: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
    odometerMax: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
    otherInfos: z.string().optional(),
    purchaseItems: z.string().optional(),
    locationId: z.string().optional(),
    chain: z.string().optional(),
    city: z.string().optional(),
    cityExactMatch: z.string().optional().transform((val) => val === 'true' || val === '1').pipe(z.boolean()).default(false),
    stateProvince: z.string().optional(),
    country: z.string().optional(),
    contract: z.string().optional(),
    invoice: z.string().optional(),
    invoiceExactMatch: z.string().optional().transform((val) => val === 'true' || val === '1').pipe(z.boolean()).default(false),
    arNumber: z.string().optional(),
    funding: z.string().optional(),
  }).optional(),
});

export const validateTransactionCard = validate({
  params: z.object({
    cardNumber: z
      .string()
      .min(1, 'Card number is required')
      .max(50, 'Card number too long')
      .regex(/^[0-9]+$/, 'Card number must contain only digits'),
  }),
  query: z.object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Use YYYY-MM-DD'),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Use YYYY-MM-DD'),
    
    showFullCardNumber: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    
    showOnlyNegative: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    
    currency: CurrencyEnum.optional().default('CAD'),
    
    // Match By Optional Information filters
    policy: z.string().optional(),
    cardholder: z.string().optional(),
    driverId: z.string().optional(),
    unit: z.string().optional(),
    subFleet: z.string().optional(),
    odometerMin: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
    odometerMax: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
    otherInfos: z.string().optional(),
    purchaseItems: z.string().optional(),
    locationId: z.string().optional(),
    chain: z.string().optional(),
    city: z.string().optional(),
    cityExactMatch: z.string().optional().transform((val) => val === 'true' || val === '1').pipe(z.boolean()).default(false),
    stateProvince: z.string().optional(),
    country: z.string().optional(),
    contract: z.string().optional(),
    invoice: z.string().optional(),
    invoiceExactMatch: z.string().optional().transform((val) => val === 'true' || val === '1').pipe(z.boolean()).default(false),
    arNumber: z.string().optional(),
    funding: z.string().optional(),
  }).refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return start <= end;
    },
    { message: 'Start date must be before or equal to end date' }
  ).refine(
    (data) => {
      if (data.odometerMin !== undefined && data.odometerMax !== undefined) {
        return data.odometerMin <= data.odometerMax;
      }
      return true;
    },
    { message: 'Odometer min must be less than or equal to max' }
  ),
});

export const validateTransactionLocation = validate({
  params: z.object({
    locationId: z
      .string()
      .min(1, 'Location ID is required')
      .max(50, 'Location ID too long')
      .regex(/^[0-9]+$/, 'Location ID must contain only digits'),
  }),
  query: z.object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Use YYYY-MM-DD'),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Use YYYY-MM-DD'),
    
    showFullCardNumber: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    
    showOnlyNegative: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
    
    currency: CurrencyEnum.optional().default('CAD'),
    
    // Match By Optional Information filters
    policy: z.string().optional(),
    cardholder: z.string().optional(),
    driverId: z.string().optional(),
    unit: z.string().optional(),
    subFleet: z.string().optional(),
    odometerMin: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
    odometerMax: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
    otherInfos: z.string().optional(),
    purchaseItems: z.string().optional(),
    chain: z.string().optional(),
    city: z.string().optional(),
    cityExactMatch: z.string().optional().transform((val) => val === 'true' || val === '1').pipe(z.boolean()).default(false),
    stateProvince: z.string().optional(),
    country: z.string().optional(),
    contract: z.string().optional(),
    invoice: z.string().optional(),
    invoiceExactMatch: z.string().optional().transform((val) => val === 'true' || val === '1').pipe(z.boolean()).default(false),
    arNumber: z.string().optional(),
    funding: z.string().optional(),
  }).refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return start <= end;
    },
    { message: 'Start date must be before or equal to end date' }
  ).refine(
    (data) => {
      if (data.odometerMin !== undefined && data.odometerMax !== undefined) {
        return data.odometerMin <= data.odometerMax;
      }
      return true;
    },
    { message: 'Odometer min must be less than or equal to max' }
  ),
});

export const validateTransactionById = validate({
  params: z.object({
    transactionId: z
      .string()
      .min(1, 'Transaction ID is required')
      .max(50, 'Transaction ID too long'),
  }),
  query: z.object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Use YYYY-MM-DD'),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Use YYYY-MM-DD'),
    
    showFullCardNumber: z
      .string()
      .optional()
      .transform((val) => val === 'true' || val === '1')
      .pipe(z.boolean())
      .default(false),
  }),
});

/**
 * Updated validation schema for excel-format endpoint
 * - startDate/endDate are OPTIONAL (required only for immediate generation)
 * - reportName/frequency trigger schedule creation
 */
const transactionExcelFormatSchema = z.object({
  // Dates - OPTIONAL (only required for immediate generation)
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  
  // Filters
  showFullCardNumber: z.coerce.boolean().optional(),
  showOnlyNegative: z.coerce.boolean().optional(),
  currency: z.enum(['CAD', 'USD', 'MXN', 'MULTI']).optional(),
  
  // All other filter params
  policy: z.string().optional(),
  cardNumber: z.string().optional(),
  cardholder: z.string().optional(),
  driverId: z.string().optional(),
  unit: z.string().optional(),
  subFleet: z.string().optional(),
  odometerMin: z.coerce.number().optional(),
  odometerMax: z.coerce.number().optional(),
  otherInfos: z.string().optional(),
  purchaseItems: z.string().optional(),
  locationId: z.string().optional(),
  chain: z.string().optional(),
  city: z.string().optional(),
  cityExactMatch: z.coerce.boolean().optional(),
  stateProvince: z.string().optional(),
  country: z.string().optional(),
  contract: z.string().optional(),
  invoice: z.string().optional(),
  invoiceExactMatch: z.coerce.boolean().optional(),
  arNumber: z.string().optional(),
  funding: z.string().optional(),
  
  // Column selection
  columns: z.string().optional(),

  // NEW: Sorting configuration
  sortBy: z.string().max(500).optional(),
  
  // Schedule parameters (all optional)
  scheduleId: z.string().uuid().optional(),
  reportName: z.string().optional(),
  scheduleEnabled: z.coerce.boolean().optional(),
  frequency: z.enum(['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly']).optional(),
  timezone: z.string().optional(),
  weeklyDays: z.string().optional(), // Comma-separated
  monthlyDay: z.coerce.number().int().min(1).max(28).optional(),
  quarterlyStartMonth: z.coerce.number().int().min(1).max(12).optional(),
  quarterlyStartDay: z.coerce.number().int().min(1).max(28).optional(),
  yearlyMonth: z.coerce.number().int().min(1).max(12).optional(),
  yearlyDay: z.coerce.number().int().min(1).max(28).optional(),
  emailAddress: z.string().email().optional(),
}).refine(
  (data) => {
    // If scheduling (reportName + frequency present), dates are NOT required
    const isScheduling = data.reportName && data.frequency;
    
    // If NOT scheduling, startDate and endDate are REQUIRED
    if (!isScheduling && (!data.startDate || !data.endDate)) {
      return false;
    }
    
    return true;
  },
  {
    message: 'startDate and endDate are required for immediate report generation, OR provide reportName and frequency for scheduling',
  }
);

/**
 * Middleware: Validate excel-format request (UPDATED)
 */
export const validateTransactionExcelFormat = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const transactionExcelFormatSchema = z.object({
      // Dates - OPTIONAL (only required for immediate modes)
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      
      // NEW: Mode 2 flag
      saveReport: z.coerce.boolean().optional().default(false),
      
      // Filters
      showFullCardNumber: z.coerce.boolean().optional(),
      showOnlyNegative: z.coerce.boolean().optional(),
      currency: z.enum(['CAD', 'USD', 'MXN', 'MULTI']).optional(),
      
      // All other filter params...
      policy: z.string().optional(),
      cardNumber: z.string().optional(),
      cardholder: z.string().optional(),
      driverId: z.string().optional(),
      unit: z.string().optional(),
      subFleet: z.string().optional(),
      odometerMin: z.coerce.number().optional(),
      odometerMax: z.coerce.number().optional(),
      otherInfos: z.string().optional(),
      purchaseItems: z.string().optional(),
      locationId: z.string().optional(),
      chain: z.string().optional(),
      city: z.string().optional(),
      cityExactMatch: z.coerce.boolean().optional(),
      stateProvince: z.string().optional(),
      country: z.string().optional(),
      contract: z.string().optional(),
      invoice: z.string().optional(),
      invoiceExactMatch: z.coerce.boolean().optional(),
      arNumber: z.string().optional(),
      funding: z.string().optional(),
      
      // Column selection & sorting
      columns: z.string().optional(),
      sortBy: z.string().max(500).optional(),

      reportType: z.enum(['build-custom-transaction']).optional().default('build-custom-transaction'),
      // NEW: viewFormat (for mode 2)
      viewFormat: z.enum(['Excel', 'PDF', 'CSV', 'Text']).optional().default('Excel'),
      
      // Schedule parameters (mode 3)
      scheduleId: z.string().uuid().optional(),
      reportName: z.string().optional(),
      scheduleEnabled: z.coerce.boolean().optional(),
      frequency: z.enum(['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly']).optional(),
      timezone: z.string().optional(),
      weeklyDays: z.string().optional(),
      monthlyDay: z.coerce.number().int().min(1).max(28).optional(),
      quarterlyStartMonth: z.coerce.number().int().min(1).max(12).optional(),
      quarterlyStartDay: z.coerce.number().int().min(1).max(28).optional(),
      yearlyMonth: z.coerce.number().int().min(1).max(12).optional(),
      yearlyDay: z.coerce.number().int().min(1).max(28).optional(),
      emailAddress: z.string().email().optional(),
    }).refine(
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
        message: 'startDate and endDate are required for immediate report generation, OR provide reportName and frequency for scheduling',
      }
    );

    const validatedData = transactionExcelFormatSchema.parse(req.query);
    (req as any).validatedQuery = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));
      
      logger.warn('Excel format validation failed', { errors: errorMessages });
      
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
 *     showFullCardNumber:
 *       in: query
 *       name: showFullCardNumber
 *       schema:
 *         type: boolean
 *         default: false
 *       description: Show entire card number (default is masked)
 *     
 *     showOnlyNegative:
 *       in: query
 *       name: showOnlyNegative
 *       schema:
 *         type: boolean
 *         default: false
 *       description: Show only negative amounts (credits)
 *     
 *     currency:
 *       in: query
 *       name: currency
 *       schema:
 *         type: string
 *         enum: [CAD, USD, MXN, MULTI]
 *         default: CAD
 *       description: Filter by currency type (MULTI shows all currencies)
 * 
 *   schemas:
 *     Transaction:
 *       type: object
 *       properties:
 *         transactionId:
 *           type: string
 *           example: "6020910"
 *         transactionDate:
 *           type: string
 *           format: date-time
 *           example: "2025-08-06T04:16:00.000-05:00"
 *         cardNumber:
 *           type: string
 *           example: "7083057500031867534"
 *         authCode:
 *           type: string
 *           example: "0001072954"
 *         fundedTotal:
 *           type: number
 *           format: double
 *           example: 21.69
 *         locationId:
 *           type: string
 *           example: "519384"
 *         locationName:
 *           type: string
 *           example: "ESSO VICTORIA"
 *         locationCity:
 *           type: string
 *           example: "VICTORIA"
 *         locationState:
 *           type: string
 *           example: "BC"
 *         lineItems:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               category:
 *                 type: string
 *                 example: "ULSD"
 *               quantity:
 *                 type: number
 *                 format: double
 *                 example: 19.5
 *               amount:
 *                 type: number
 *                 format: double
 *                 example: 21.69
 *               ppu:
 *                 type: number
 *                 format: double
 *                 example: 1.113
 *     
 *     TransactionSummary:
 *       type: object
 *       properties:
 *         totalTransactions:
 *           type: integer
 *           example: 5
 *         totalAmount:
 *           type: number
 *           format: double
 *           example: 124.09
 *         totalTax:
 *           type: number
 *           format: double
 *           example: 15.23
 *         totalQuantity:
 *           type: number
 *           format: double
 *           example: 111.6
 *         dateRange:
 *           type: object
 *           properties:
 *             start:
 *               type: string
 *               format: date-time
 *             end:
 *               type: string
 *               format: date-time
 *         currencies:
 *           type: array
 *           items:
 *             type: string
 *           example: ["CAD"]
 *         locations:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *               name:
 *                 type: string
 *               count:
 *                 type: integer
 *         fuelTypes:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *               quantity:
 *                 type: number
 *               amount:
 *                 type: number
 */