// src/middleware/reportValidations/scheduleValidation.ts

import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AppError } from '../errorHandler.js';
import { logger } from '../../config/logger.js';

/**
 * Validation schema for creating scheduled report
 */
const createScheduleSchema = z.object({
  reportName: z
    .string()
    .min(1, 'Report name is required')
    .max(255, 'Report name must be less than 255 characters')
    .trim(),
  
  scheduleEnabled: z.boolean().default(true),
  
  frequency: z.enum(['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly']),
  
  timezone: z
    .string()
    .min(1, 'Timezone is required')
    .max(50)
    .default('America/Chicago'),
  
  // Weekly parameters
  weeklyDays: z
    .array(z.enum(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']))
    .optional()
    .refine(
      (days) => {
        if (!days) return true;
        return days.length > 0 && days.length <= 7;
      },
      { message: 'Weekly days must have at least 1 and at most 7 days' }
    ),
  
  // Monthly parameters
  monthlyDay: z
    .number()
    .int()
    .min(1, 'Day must be between 1 and 28')
    .max(28, 'Day must be between 1 and 28')
    .optional(),
  
  // Quarterly parameters
  quarterlyStartMonth: z
    .number()
    .int()
    .min(1, 'Month must be between 1 and 12')
    .max(12, 'Month must be between 1 and 12')
    .optional(),
  
  quarterlyStartDay: z
    .number()
    .int()
    .min(1, 'Day must be between 1 and 28')
    .max(28, 'Day must be between 1 and 28')
    .optional(),
  
  // Yearly parameters
  yearlyMonth: z
    .number()
    .int()
    .min(1, 'Month must be between 1 and 12')
    .max(12, 'Month must be between 1 and 12')
    .optional(),
  
  yearlyDay: z
    .number()
    .int()
    .min(1, 'Day must be between 1 and 28')
    .max(28, 'Day must be between 1 and 28')
    .optional(),
  
  // Delivery
  emailAddress: z
    .string()
    .email('Invalid email format')
    .max(255)
    .optional(),
  
  // Transaction filters
  filters: z.object({
    showFullCardNumber: z.boolean().optional(),
    showOnlyNegative: z.boolean().optional(),
    currency: z.string().optional(),
    policy: z.string().optional(),
    cardNumber: z.string().optional(),
    cardholder: z.string().optional(),
    driverId: z.string().optional(),
    unit: z.string().optional(),
    subFleet: z.string().optional(),
    odometerMin: z.number().optional(),
    odometerMax: z.number().optional(),
    otherInfos: z.string().optional(),
    purchaseItems: z.string().optional(),
    locationId: z.string().optional(),
    chain: z.string().optional(),
    city: z.string().optional(),
    cityExactMatch: z.boolean().optional(),
    stateProvince: z.string().optional(),
    country: z.string().optional(),
    contract: z.string().optional(),
    invoice: z.string().optional(),
    invoiceExactMatch: z.boolean().optional(),
    arNumber: z.string().optional(),
    funding: z.string().optional(),
  }).optional(),
  
  // Column selection
  columns: z.array(z.string()).optional(),
  
  // NEW: Sorting configuration
  sortBy: z
    .string()
    .max(500, 'Sort configuration must be less than 500 characters')
    .optional()
    .refine(
      (sortBy) => {
        if (!sortBy) return true;
        
        // Validate format: "Column:order,Column:order"
        const rules = sortBy.split(',');
        if (rules.length > 5) return false;
        
        return rules.every(rule => {
          const [column, order] = rule.split(':');
          return column && (order === 'asc' || order === 'desc');
        });
      },
      {
        message: 'sortBy must be in format "Column:asc,Column:desc" with max 5 columns',
      }
    ),
}).refine(
  (data) => {
    // Validate frequency-specific parameters
    if (data.frequency === 'weekly' || data.frequency === 'biweekly') {
      return data.weeklyDays && data.weeklyDays.length > 0;
    }
    return true;
  },
  {
    message: 'Weekly/BiWeekly schedules require at least one day to be selected',
    path: ['weeklyDays'],
  }
).refine(
  (data) => {
    if (data.frequency === 'monthly') {
      return data.monthlyDay !== undefined;
    }
    return true;
  },
  {
    message: 'Monthly schedules require a day to be specified',
    path: ['monthlyDay'],
  }
).refine(
  (data) => {
    if (data.frequency === 'quarterly') {
      return data.quarterlyStartMonth !== undefined && data.quarterlyStartDay !== undefined;
    }
    return true;
  },
  {
    message: 'Quarterly schedules require start month and day',
    path: ['quarterlyStartMonth'],
  }
).refine(
  (data) => {
    if (data.frequency === 'yearly') {
      return data.yearlyMonth !== undefined && data.yearlyDay !== undefined;
    }
    return true;
  },
  {
    message: 'Yearly schedules require month and day',
    path: ['yearlyMonth'],
  }
);

/**
 * Validation schema for updating scheduled report
 */
const updateScheduleSchema = createScheduleSchema.partial();

/**
 * Validation schema for schedule ID parameter
 */
const scheduleIdParamSchema = z.object({
  scheduleId: z.string().uuid('Invalid schedule ID format'),
});

/**
 * Middleware: Validate create schedule request
 */
export const validateCreateSchedule = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = createScheduleSchema.parse(req.body);
    (req as any).validatedBody = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err: any) => ({
        field: err.path.join('.'),
        message: err.message,
      }));
      
      logger.warn('Schedule validation failed', { errors: errorMessages });
      
      next(
        new AppError(
          `Validation failed: ${errorMessages.map((e: any) => e.message).join(', ')}`,
          400
        )
      );
    } else {
      next(error);
    }
  }
};

/**
 * Middleware: Validate update schedule request
 */
export const validateUpdateSchedule = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Validate params
    const validatedParams = scheduleIdParamSchema.parse(req.params);
    (req as any).validatedParams = validatedParams;
    
    // Validate body
    const validatedBody = updateScheduleSchema.parse(req.body);
    (req as any).validatedBody = validatedBody;
    
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err: any) => ({
        field: err.path.join('.'),
        message: err.message,
      }));
      
      logger.warn('Schedule update validation failed', { errors: errorMessages });
      
      next(
        new AppError(
          `Validation failed: ${errorMessages.map((e: any) => e.message).join(', ')}`,
          400
        )
      );
    } else {
      next(error);
    }
  }
};

/**
 * Middleware: Validate schedule ID parameter
 */
export const validateScheduleId = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedParams = scheduleIdParamSchema.parse(req.params);
    (req as any).validatedParams = validatedParams;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err: any) => ({
        field: err.path.join('.'),
        message: err.message,
      }));
      
      logger.warn('Schedule ID validation failed', { errors: errorMessages });
      
      next(
        new AppError(
          `Validation failed: ${errorMessages.map((e: any) => e.message).join(', ')}`,
          400
        )
      );
    } else {
      next(error);
    }
  }
};