// src/database/schemas/scheduledReports.schema.ts

/*
For Deployment Compatibility
*/
import { users } from './user.schema.js';

/*
For Local Compatibility
*/
//import { users } from './user.schema.ts';

import {
  pgTable,
  uuid,
  varchar,
  boolean,
  timestamp,
  pgEnum,
  index,
  text,
  jsonb,
  integer,
} from 'drizzle-orm/pg-core';
import { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

import { CurrencyType } from '../../utils/transactionUtils.js';

export const reportTypeEnum = pgEnum('report_type', [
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
] as const);

// Enums
export const scheduleFrequencyEnum = pgEnum('schedule_frequency', [
  'daily',
  'weekly',
  'biweekly',
  'monthly',
  'quarterly',
  'yearly',
]);

export const reportStatusEnum = pgEnum('report_status', [
  'active',
  'paused',
  'failed',
  'completed',
]);

// Scheduled Reports table
export const scheduledReports = pgTable(
  'scheduled_reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    // Report Configuration
    reportName: varchar('report_name', { length: 255 }).notNull(),
    scheduleEnabled: boolean('schedule_enabled').default(true).notNull(),

    // Schedule Settings

    frequency: scheduleFrequencyEnum('frequency'),
    cronExpression: varchar('cron_expression', { length: 100 }).default(''), // ✅ Allow null

    timezone: varchar('timezone', { length: 50 })
      .notNull()
      .default('America/Chicago'),

    // Weekly: days of week (e.g., ["sunday", "monday"])
    weeklyDays: jsonb('weekly_days').$type<string[]>(),

    // Monthly: day of month (1-28)
    monthlyDay: integer('monthly_day'),

    // Quarterly: start month (1-12) and day (1-28)
    quarterlyStartMonth: integer('quarterly_start_month'),
    quarterlyStartDay: integer('quarterly_start_day'),

    // Yearly: month (1-12) and day (1-28)
    yearlyMonth: integer('yearly_month'),
    yearlyDay: integer('yearly_day'),

    // Delivery Settings
    emailAddress: varchar('email_address', { length: 255 }),

    // Transaction Filters (JSON)
    filters: jsonb('filters').$type<{
      showFullCardNumber?: boolean;
      showOnlyNegative?: boolean;
      currency?: CurrencyType;
      policy?: string;
      cardNumber?: string;
      cardholder?: string;
      driverId?: string;
      unit?: string;
      subFleet?: string;
      odometerMin?: number;
      odometerMax?: number;
      otherInfos?: string;
      purchaseItems?: string;
      locationId?: string;
      chain?: string;
      city?: string;
      cityExactMatch?: boolean;
      stateProvince?: string;
      country?: string;
      contract?: string;
      invoice?: string;
      invoiceExactMatch?: boolean;
      arNumber?: string;
      funding?: string;
      createdSince?: string;
      productType?: string;
      // Card Status Report filters (NEW)
      status?: string;
      includeLastUsage?: boolean;
      includeSmartFundsBalance?: boolean;
      additionalPrompts?: string[];
    }>(),

    // Column Selection
    columns: jsonb('columns').$type<string[]>(), // Array of column names

    // NEW: Sorting Configuration
    sortBy: varchar('sort_by', { length: 500 }), // e.g., "Driver Name:asc,Amount:desc"

    reportType: reportTypeEnum('report_type')
      .default('build-custom-transaction')
      .notNull(),
    viewFormat: varchar('view_format', { length: 20 }).default('Excel'), // NEW

    // Status & Metadata
    status: reportStatusEnum('status').default('active').notNull(),
    lastRunAt: timestamp('last_run_at', { withTimezone: true }),
    nextRunAt: timestamp('next_run_at', { withTimezone: true }),
    lastSuccessAt: timestamp('last_success_at', { withTimezone: true }),
    lastErrorMessage: text('last_error_message'),
    runCount: integer('run_count').default(0).notNull(),

    // S3 Info (last generated report)
    lastReportS3Key: varchar('last_report_s3_key', { length: 500 }),
    lastReportS3Url: varchar('last_report_s3_url', { length: 1000 }),

    // Timestamps
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIdx: index('scheduled_reports_user_id_idx').on(table.userId),
    statusIdx: index('scheduled_reports_status_idx').on(table.status),
    nextRunIdx: index('scheduled_reports_next_run_idx').on(table.nextRunAt),
    scheduleEnabledIdx: index('scheduled_reports_enabled_idx').on(
      table.scheduleEnabled
    ),
  })
);

// Type inference
export type ScheduledReport = InferSelectModel<typeof scheduledReports>;
export type NewScheduledReport = InferInsertModel<typeof scheduledReports>;

// Zod Schemas
export const insertScheduledReportSchema = createInsertSchema(
  scheduledReports,
  {
    reportName: z
      .string()
      .min(1, 'Report name is required')
      .max(255, 'Report name must be less than 255 characters')
      .trim(),

    scheduleEnabled: z.boolean().default(true),

    frequency: z.enum([
      'daily',
      'weekly',
      'biweekly',
      'monthly',
      'quarterly',
      'yearly',
    ]),

    timezone: z
      .string()
      .min(1, 'Timezone is required')
      .max(50)
      .default('America/Chicago'),

    weeklyDays: z
      .array(
        z.enum([
          'sunday',
          'monday',
          'tuesday',
          'wednesday',
          'thursday',
          'friday',
          'saturday',
        ])
      )
      .optional()
      .refine(
        (days) => {
          if (!days) return true;
          return days.length > 0 && days.length <= 7;
        },
        { message: 'Weekly days must have at least 1 and at most 7 days' }
      ),

    monthlyDay: z
      .number()
      .int()
      .min(1, 'Day must be between 1 and 28')
      .max(28, 'Day must be between 1 and 28')
      .optional(),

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

    emailAddress: z.string().email('Invalid email format').max(255).optional(),

    filters: z
      .object({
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
        createdSince: z.string().optional(),
        productType: z.string().optional(),
        // Card Status Report filters (NEW)
        status: z.string().optional(),
        includeLastUsage: z.boolean().optional(),
        includeSmartFundsBalance: z.boolean().optional(),
        additionalPrompts: z.array(z.string()).optional(),
      })
      .optional(),

    columns: z.array(z.string()).optional(),

    // NEW: Sorting validation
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

          return rules.every((rule) => {
            const [column, order] = rule.split(':');
            return column && (order === 'asc' || order === 'desc');
          });
        },
        {
          message:
            'sortBy must be in format "Column:asc,Column:desc" with max 5 columns',
        }
      ),

    reportType: z
      .enum([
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
      ] as const)
      .default('transaction'),

    viewFormat: z
      .string()
      .min(1, 'View format is required')
      .max(20)
      .default('Excel')
      .refine((format) => ['Excel', 'PDF', 'CSV', 'Text'].includes(format), {
        message: 'View format must be one of: Excel, PDF, CSV, Text',
      }),

    status: z
      .enum(['active', 'paused', 'failed', 'completed'])
      .default('active'),
  }
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastRunAt: true,
  nextRunAt: true,
  lastSuccessAt: true,
  lastErrorMessage: true,
  runCount: true,
  lastReportS3Key: true,
  lastReportS3Url: true,
  cronExpression: true, // Generated from frequency + params
});

export const selectScheduledReportSchema = createSelectSchema(scheduledReports);

export const updateScheduledReportSchema = insertScheduledReportSchema
  .partial()
  .extend({
    id: z.string().uuid(),
  });

// Type exports
export type InsertScheduledReport = z.infer<typeof insertScheduledReportSchema>;
export type UpdateScheduledReport = z.infer<typeof updateScheduledReportSchema>;
export type ScheduleFrequency =
  | 'daily'
  | 'weekly'
  | 'biweekly'
  | 'monthly'
  | 'quarterly'
  | 'yearly';
export type ReportStatus = 'active' | 'paused' | 'failed' | 'completed';

// Constants
export const SCHEDULE_FREQUENCIES = {
  DAILY: 'daily' as const,
  WEEKLY: 'weekly' as const,
  BIWEEKLY: 'biweekly' as const,
  MONTHLY: 'monthly' as const,
  QUARTERLY: 'quarterly' as const,
  YEARLY: 'yearly' as const,
} as const;

export const REPORT_STATUSES = {
  ACTIVE: 'active' as const,
  PAUSED: 'paused' as const,
  FAILED: 'failed' as const,
  COMPLETED: 'completed' as const,
} as const;

// Validation helpers
export const isActiveSchedule = (report: {
  status: string;
  scheduleEnabled: boolean;
}): boolean => {
  return report.status === 'active' && report.scheduleEnabled === true;
};

export type ReportType =
  | 'build-custom-transaction'
  | 'card-status'
  | 'dealer-transaction'
  | 'enhanced-transaction'
  | 'external-reports'
  | 'fixed-card-export'
  | 'fuel-summary'
  | 'fuel-tax'
  | 'inclusive-canadian-fuel-tax'
  | 'reject-transaction'
  | 'transaction'
  | 'volume-by-state-province';
