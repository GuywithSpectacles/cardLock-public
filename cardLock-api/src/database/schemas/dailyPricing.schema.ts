// src/database/schemas/dailyPricing.schema.ts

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
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

// Daily Pricing table
export const dailyPricing = pgTable(
  'daily_pricing',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    filename: varchar('filename', { length: 255 }).notNull(),
    s3Key: varchar('s3_key', { length: 500 }).notNull(),
    s3Url: varchar('s3_url', { length: 1000 }).notNull(),
    dayOfUpload: varchar('day_of_upload', { length: 20 }).notNull(), // Monday, Tuesday, etc.
    dateOfUpload: timestamp('date_of_upload', { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    createdByIdx: index('daily_pricing_created_by_idx').on(table.createdBy),
    dateOfUploadIdx: index('daily_pricing_date_of_upload_idx').on(
      table.dateOfUpload
    ),
    createdAtIdx: index('daily_pricing_created_at_idx').on(table.createdAt),
  })
);

// Type inference
export type DailyPricing = InferSelectModel<typeof dailyPricing>;
export type NewDailyPricing = InferInsertModel<typeof dailyPricing>;

// Zod Schemas for validation
export const insertDailyPricingSchema = createInsertSchema(dailyPricing, {
  filename: z
    .string()
    .min(1, 'Filename is required')
    .max(255, 'Filename must be less than 255 characters')
    .trim()
    .refine(
      (filename) => {
        // Validate file extension
        return filename.toLowerCase().endsWith('.pdf');
      },
      { message: 'Filename must end with .pdf' }
    ),

  s3Key: z
    .string()
    .min(1, 'S3 key is required')
    .max(500, 'S3 key must be less than 500 characters'),

  s3Url: z
    .string()
    .url('S3 URL must be a valid URL')
    .max(1000, 'S3 URL must be less than 1000 characters'),

  dayOfUpload: z
    .string()
    .min(1, 'Day of upload is required')
    .max(20, 'Day of upload must be less than 20 characters')
    .refine(
      (day) => {
        const validDays = [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ];
        return validDays.includes(day);
      },
      { message: 'Day of upload must be a valid day of the week' }
    ),

  dateOfUpload: z.coerce.date(),

  createdBy: z.string().uuid('Created by must be a valid UUID'),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectDailyPricingSchema = createSelectSchema(dailyPricing);

export const updateDailyPricingSchema = createInsertSchema(dailyPricing)
  .partial()
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    createdBy: true, // Cannot change creator
    dateOfUpload: true, // Cannot change upload date
    dayOfUpload: true, // Cannot change upload day
  })
  .extend({
    filename: z
      .string()
      .min(1, 'Filename is required')
      .max(255, 'Filename must be less than 255 characters')
      .trim()
      .refine(
        (filename) => {
          return filename.toLowerCase().endsWith('.pdf');
        },
        { message: 'Filename must end with .pdf' }
      )
      .optional(),

    s3Key: z
      .string()
      .min(1, 'S3 key is required')
      .max(500, 'S3 key must be less than 500 characters')
      .optional(),

    s3Url: z
      .string()
      .url('S3 URL must be a valid URL')
      .max(1000, 'S3 URL must be less than 1000 characters')
      .optional(),
  });

// Public daily pricing schema (safe for API responses)
export const publicDailyPricingSchema = selectDailyPricingSchema;

// Type exports
export type InsertDailyPricing = z.infer<typeof insertDailyPricingSchema>;
export type UpdateDailyPricing = z.infer<typeof updateDailyPricingSchema>;
export type PublicDailyPricing = z.infer<typeof publicDailyPricingSchema>;

// Constants
export const VALID_DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export type DayOfWeek = (typeof VALID_DAYS_OF_WEEK)[number];

// Validation helpers
export const isValidDayOfWeek = (day: string): day is DayOfWeek => {
  return VALID_DAYS_OF_WEEK.includes(day as DayOfWeek);
};

export const isPDFFile = (filename: string): boolean => {
  return filename.toLowerCase().endsWith('.pdf');
};